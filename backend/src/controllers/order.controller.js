const crypto = require('crypto');
const { query, withTransaction } = require('../config/db');
const env = require('../config/env');
const { emitToAdmins } = require('../config/socket');
const { sendOwnerOrderEmail, sendLowStockEmail } = require('../services/email.service');
const {
  getLowStockThreshold,
  createNotification,
  broadcastNotification,
} = require('../services/notification.service');
const { isValidMobile, sanitizePositiveNumber } = require('../utils/validators');

const FREE_DELIVERY_THRESHOLD = 399;
const STANDARD_DELIVERY_FEE = 30;
const CANCELLABLE_STATUSES = ['Pending', 'Accepted', 'Preparing'];

function hashCancelToken(rawToken) {
  return crypto.createHash('sha256').update(String(rawToken)).digest('hex');
}

function verifyCancelToken(rawToken, storedHash) {
  if (!rawToken || !storedHash || typeof rawToken !== 'string') return false;
  const candidateHash = hashCancelToken(rawToken.trim());
  const a = Buffer.from(candidateHash, 'utf8');
  const b = Buffer.from(String(storedHash), 'utf8');
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

function normalizePhoneDigits(value) {
  return String(value || '').replace(/\D/g, '').slice(-10);
}

function formatOrder(orderRow, itemRows = []) {
  return {
    id: orderRow.id,
    orderCode: orderRow.order_code,
    userId: orderRow.user_id,
    customerName: orderRow.customer_name,
    customerMobile: orderRow.customer_mobile,
    hostelBlock: orderRow.hostel_block || '',
    roomNumber: orderRow.room_number || '',
    deliveryAddress: orderRow.delivery_address,
    city: orderRow.city,
    pincode: orderRow.pincode,
    deliveryInstructions: orderRow.delivery_instructions || '',
    paymentMethod: orderRow.payment_method,
    expectedDeliveryTime: orderRow.expected_delivery_time || env.expectedDeliveryTime,
    subtotal: Number(orderRow.subtotal),
    deliveryFee: Number(orderRow.delivery_fee),
    totalAmount: Number(orderRow.total_amount),
    status: orderRow.status,
    stockRestored: orderRow.stock_restored,
    createdAt: orderRow.created_at,
    updatedAt: orderRow.updated_at,
    items: itemRows.map((i) => ({
      id: i.id,
      productId: i.product_id,
      productName: i.product_name,
      productImage: i.product_image,
      pricePerKg: Number(i.price_per_kg),
      quantityKg: Number(i.quantity_kg),
      unitLabel: i.unit_label || 'kg',
      lineTotal: Number(i.line_total),
    })),
  };
}

async function hydrateOrder(orderRow) {
  const itemsRes = await query(
    `SELECT id, order_id, product_id, product_name, product_image, price_per_kg, quantity_kg, unit_label, line_total
     FROM order_items WHERE order_id = $1 ORDER BY id ASC`,
    [orderRow.id]
  );
  return formatOrder(orderRow, itemsRes.rows);
}

function extractCancelToken(req) {
  return String(
    req.headers['x-cancel-token'] ||
      req.body?.cancelToken ||
      req.query?.cancelToken ||
      ''
  ).trim();
}

async function placeOrder(req, res, next) {
  try {
    const {
      customerName,
      customerMobile,
      hostelBlock = '',
      roomNumber = '',
      deliveryAddress = '',
      city = '',
      pincode = '',
      deliveryInstructions = '',
      paymentMethod = 'COD',
      items,
      idempotencyKey: bodyIdempotencyKey,
    } = req.body || {};

    const idempotencyKey =
      String(req.headers['idempotency-key'] || bodyIdempotencyKey || '').trim() || null;

    const cleanHostel = String(hostelBlock || '').trim();
    const cleanRoom = String(roomNumber || '').trim();
    const rawAddress = String(deliveryAddress || '').trim();

    // 1. Validate guest delivery info
    if (!customerName || String(customerName).trim().length < 2) {
      return res.status(400).json({ success: false, message: 'Please enter your name.' });
    }
    if (!isValidMobile(String(customerMobile || ''))) {
      return res.status(400).json({ success: false, message: 'Please enter a valid 10-digit phone number.' });
    }

    let finalAddress = rawAddress;
    if (cleanHostel || cleanRoom) {
      if (cleanHostel.length < 2) {
        return res.status(400).json({ success: false, message: 'Please enter your hostel / block.' });
      }
      if (!cleanRoom) {
        return res.status(400).json({ success: false, message: 'Please enter your room number.' });
      }
      finalAddress = `${cleanHostel}, Room ${cleanRoom}`;
    } else if (finalAddress.length < 4) {
      return res.status(400).json({
        success: false,
        message: 'Please enter your hostel/block and room number.',
      });
    }

    const finalCity = String(city || '').trim() || 'Campus Hostel';
    const finalPincode = String(pincode || '').trim() || '532402';

    if (!Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ success: false, message: 'Your cart is empty.' });
    }

    // Check duplicate submission fast-path
    if (idempotencyKey) {
      const existingRes = await query(
        'SELECT * FROM orders WHERE idempotency_key = $1',
        [idempotencyKey]
      );
      if (existingRes.rows.length > 0) {
        const existingOrder = await hydrateOrder(existingRes.rows[0]);
        return res.status(200).json({
          success: true,
          duplicate: true,
          message: 'Order already placed.',
          order: existingOrder,
        });
      }
    }

    // Consolidate duplicate product IDs in payload and sort by ID to prevent deadlocks
    const consolidated = new Map();
    for (const raw of items) {
      const productId = Number(raw.productId);
      const qty = sanitizePositiveNumber(raw.quantityKg);
      if (!Number.isInteger(productId) || !qty) {
        return res.status(400).json({ success: false, message: 'Invalid item quantity in your cart.' });
      }
      consolidated.set(productId, Math.round(((consolidated.get(productId) || 0) + qty) * 100) / 100);
    }

    const sortedItems = Array.from(consolidated.entries())
      .map(([productId, quantityKg]) => ({ productId, quantityKg }))
      .sort((a, b) => a.productId - b.productId);

    // Generate cryptographically secure per-order cancellation token (store SHA-256 hash only)
    const rawCancelToken = crypto.randomBytes(32).toString('hex');
    const cancelTokenHash = hashCancelToken(rawCancelToken);

    const txResult = await withTransaction(async (client) => {
      if (idempotencyKey) {
        const dup = await client.query(
          'SELECT * FROM orders WHERE idempotency_key = $1',
          [idempotencyKey]
        );
        if (dup.rows.length > 0) {
          const dupItems = await client.query(
            'SELECT * FROM order_items WHERE order_id = $1 ORDER BY id ASC',
            [dup.rows[0].id]
          );
          return { duplicate: true, orderRow: dup.rows[0], itemRows: dupItems.rows, lowStockAlerts: [] };
        }
      }

      const thresholdKg = await getLowStockThreshold(client);
      const lockedProducts = [];
      let subtotal = 0;

      // 2. Verify product availability and stock with row-level locks
      for (const reqItem of sortedItems) {
        const pRes = await client.query(
          `SELECT id, name, price_per_kg, stock_kg, unit_label, image_url, is_available
           FROM products WHERE id = $1 FOR UPDATE`,
          [reqItem.productId]
        );
        if (pRes.rows.length === 0) {
          const err = new Error('One of the items in your cart is no longer available.');
          err.statusCode = 400;
          throw err;
        }
        const product = pRes.rows[0];
        const availableStock = Number(product.stock_kg);
        const unitLabel = product.unit_label || 'kg';
        const unitText = unitLabel === 'pack' ? (availableStock === 1 ? 'pack' : 'packs') : 'kg';

        if (!product.is_available || availableStock <= 0) {
          const err = new Error(`${product.name} is currently out of stock.`);
          err.statusCode = 409;
          throw err;
        }
        if (reqItem.quantityKg > availableStock) {
          const err = new Error(
            `Only ${availableStock} ${unitText} of ${product.name} is available right now.`
          );
          err.statusCode = 409;
          throw err;
        }

        const pricePerKg = Number(product.price_per_kg);
        const lineTotal = Math.round(pricePerKg * reqItem.quantityKg * 100) / 100;
        subtotal += lineTotal;

        lockedProducts.push({
          product,
          quantityKg: reqItem.quantityKg,
          pricePerKg,
          lineTotal,
          newStock: Math.round((availableStock - reqItem.quantityKg) * 100) / 100,
        });
      }

      subtotal = Math.round(subtotal * 100) / 100;
      const deliveryFee = subtotal >= FREE_DELIVERY_THRESHOLD ? 0 : STANDARD_DELIVERY_FEE;
      const totalAmount = Math.round((subtotal + deliveryFee) * 100) / 100;

      // 3. Generate unique order code via sequence
      const seqRes = await client.query("SELECT nextval('order_code_seq') AS num");
      const orderCode = `ORD${seqRes.rows[0].num}`;

      // 4. Create guest order record (user_id is NULL for guest orders)
      const orderInsert = await client.query(
        `INSERT INTO orders (
           order_code, user_id, idempotency_key, customer_name, customer_mobile,
           hostel_block, room_number, delivery_address, city, pincode,
           delivery_instructions, payment_method, expected_delivery_time,
           subtotal, delivery_fee, total_amount, status, cancel_token_hash
         )
         VALUES ($1, NULL, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, 'Pending', $16)
         RETURNING *`,
        [
          orderCode,
          idempotencyKey,
          customerName.trim(),
          String(customerMobile).trim(),
          cleanHostel || null,
          cleanRoom || null,
          finalAddress,
          finalCity,
          finalPincode,
          String(deliveryInstructions || '').trim(),
          paymentMethod === 'COD' ? 'COD' : 'COD',
          env.expectedDeliveryTime,
          subtotal,
          deliveryFee,
          totalAmount,
          cancelTokenHash,
        ]
      );
      const orderRow = orderInsert.rows[0];

      // 5. Save order items and reduce stock safely
      const itemRows = [];
      const lowStockAlerts = [];

      for (const entry of lockedProducts) {
        const unitLabel = entry.product.unit_label || 'kg';
        const oiRes = await client.query(
          `INSERT INTO order_items (
             order_id, product_id, product_name, product_image, price_per_kg, quantity_kg, unit_label, line_total
           )
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
           RETURNING *`,
          [
            orderRow.id,
            entry.product.id,
            entry.product.name,
            entry.product.image_url,
            entry.pricePerKg,
            entry.quantityKg,
            unitLabel,
            entry.lineTotal,
          ]
        );
        itemRows.push(oiRes.rows[0]);

        const markUnavailable = entry.newStock <= 0;
        const updatedProdRes = await client.query(
          `UPDATE products
           SET stock_kg = $1,
               is_available = CASE WHEN $2 THEN FALSE ELSE is_available END
           WHERE id = $3
           RETURNING id, name, stock_kg, unit_label, is_available`,
          [entry.newStock, markUnavailable, entry.product.id]
        );

        if (entry.newStock <= thresholdKg) {
          const updatedProd = updatedProdRes.rows[0];
          const uLabel = updatedProd.unit_label || 'kg';
          const alertNotif = await createNotification(
            {
              type: 'low_stock',
              title: markUnavailable
                ? `Out of Stock: ${updatedProd.name}`
                : `Low Stock Alert: ${updatedProd.name}`,
              message: markUnavailable
                ? `${updatedProd.name} reached 0 ${uLabel} and was automatically marked unavailable.`
                : `${updatedProd.name} has only ${entry.newStock} ${uLabel} left (threshold: ${thresholdKg}).`,
              productId: updatedProd.id,
              payload: {
                productId: updatedProd.id,
                productName: updatedProd.name,
                stockKg: entry.newStock,
                unitLabel: uLabel,
                thresholdKg,
                outOfStock: markUnavailable,
              },
            },
            client
          );
          lowStockAlerts.push({ product: updatedProd, thresholdKg, notification: alertNotif });
        }
      }

      // 6. Create admin notification
      const orderNotification = await createNotification(
        {
          type: 'new_order',
          title: `NEW ORDER RECEIVED! ${orderRow.order_code}`,
          message: `${orderRow.customer_name} (${orderRow.delivery_address}) ordered ${itemRows.length} item(s) — ₹${Number(orderRow.total_amount)}`,
          orderId: orderRow.id,
          payload: {
            orderId: orderRow.id,
            orderCode: orderRow.order_code,
            customerName: orderRow.customer_name,
            customerMobile: orderRow.customer_mobile,
            deliveryAddress: orderRow.delivery_address,
            items: itemRows.map((i) => ({
              productName: i.product_name,
              quantityKg: Number(i.quantity_kg),
              unitLabel: i.unit_label || 'kg',
              pricePerKg: Number(i.price_per_kg),
              lineTotal: Number(i.line_total),
            })),
            totalAmount: Number(orderRow.total_amount),
            expectedDeliveryTime: orderRow.expected_delivery_time || env.expectedDeliveryTime,
            status: orderRow.status,
          },
        },
        client
      );

      return {
        duplicate: false,
        orderRow,
        itemRows,
        orderNotification,
        lowStockAlerts,
      };
    });

    const formattedOrder = formatOrder(txResult.orderRow, txResult.itemRows);

    if (txResult.duplicate) {
      return res.status(200).json({
        success: true,
        duplicate: true,
        message: 'Order already placed.',
        order: formattedOrder,
      });
    }

    // Broadcast real-time Socket.IO alerts to authenticated admins
    emitToAdmins('order:new', {
      order: formattedOrder,
      notification: txResult.orderNotification,
    });
    broadcastNotification(txResult.orderNotification, 'notification:new');

    for (const alert of txResult.lowStockAlerts) {
      broadcastNotification(alert.notification, 'notification:new');
      emitToAdmins('inventory:low_stock', alert.notification.payload);
    }

    // Non-blocking owner email alerts
    sendOwnerOrderEmail({ order: txResult.orderRow, items: txResult.itemRows }).catch(() => {});
    for (const alert of txResult.lowStockAlerts) {
      sendLowStockEmail({ product: alert.product, thresholdKg: alert.thresholdKg }).catch(() => {});
    }

    return res.status(201).json({
      success: true,
      message: 'Order placed successfully!',
      order: {
        ...formattedOrder,
        cancelToken: rawCancelToken,
      },
      cancelToken: rawCancelToken,
    });
  } catch (err) {
    if (err.code === '23505' && err.constraint && err.constraint.includes('idempotency')) {
      const key = String(req.headers['idempotency-key'] || req.body?.idempotencyKey || '').trim();
      if (key) {
        const dup = await query('SELECT * FROM orders WHERE idempotency_key = $1', [key]);
        if (dup.rows.length > 0) {
          const existingOrder = await hydrateOrder(dup.rows[0]);
          return res.status(200).json({
            success: true,
            duplicate: true,
            message: 'Order already placed.',
            order: existingOrder,
          });
        }
      }
    }
    return next(err);
  }
}

async function getOrderById(req, res, next) {
  try {
    const { id } = req.params;
    const isNumeric = /^\d+$/.test(id);
    const isOrderCode = /^ORD\d+$/i.test(id);
    if (!isNumeric && !isOrderCode) {
      return res.status(404).json({ success: false, message: 'Order not found.' });
    }
    const cancelToken = extractCancelToken(req);

    const result = await query(
      `SELECT * FROM orders WHERE ${isNumeric ? 'id = $1' : 'order_code = UPPER($1)'}`,
      [isNumeric ? Number(id) : id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ success: false, message: 'Order not found.' });
    }

    const orderRow = result.rows[0];
    const isAdmin = req.user?.role === 'admin';
    const hasValidToken = verifyCancelToken(cancelToken, orderRow.cancel_token_hash);

    if (!isAdmin && !hasValidToken) {
      return res.status(403).json({
        success: false,
        message: 'A valid order access token is required to view this order.',
      });
    }

    const order = await hydrateOrder(orderRow);
    return res.json({ success: true, order, canCancelByToken: hasValidToken });
  } catch (err) {
    return next(err);
  }
}

async function lookupOrder(req, res, next) {
  try {
    const { orderCode, customerMobile } = req.body || {};
    const code = String(orderCode || '').trim().toUpperCase();
    const phoneDigits = normalizePhoneDigits(customerMobile);

    if (!code || phoneDigits.length < 10) {
      return res.status(400).json({
        success: false,
        message: 'Please enter both your Order ID and 10-digit phone number.',
      });
    }

    const result = await query('SELECT * FROM orders WHERE UPPER(order_code) = $1', [code]);
    if (result.rows.length === 0) {
      return res.status(404).json({ success: false, message: 'No matching order found.' });
    }

    const orderRow = result.rows[0];
    if (normalizePhoneDigits(orderRow.customer_mobile) !== phoneDigits) {
      return res.status(404).json({ success: false, message: 'No matching order found.' });
    }

    const order = await hydrateOrder(orderRow);
    return res.json({ success: true, order });
  } catch (err) {
    return next(err);
  }
}

async function cancelGuestOrder(req, res, next) {
  try {
    const { id } = req.params;
    const isNumeric = /^\d+$/.test(id);
    const isOrderCode = /^ORD\d+$/i.test(id);
    if (!isNumeric && !isOrderCode) {
      return res.status(404).json({ success: false, message: 'Order not found.' });
    }
    const cancelToken = extractCancelToken(req);

    const txResult = await withTransaction(async (client) => {
      const orderRes = await client.query(
        `SELECT * FROM orders
         WHERE ${isNumeric ? 'id = $1' : 'order_code = UPPER($1)'}
         FOR UPDATE`,
        [isNumeric ? Number(id) : id]
      );

      if (orderRes.rows.length === 0) {
        const err = new Error('Order not found.');
        err.statusCode = 404;
        throw err;
      }

      const current = orderRes.rows[0];
      const isAdmin = req.user?.role === 'admin';
      const hasValidToken = verifyCancelToken(cancelToken, current.cancel_token_hash);

      if (!isAdmin && !hasValidToken) {
        const err = new Error('Invalid or missing order cancellation token. You can only cancel your own order.');
        err.statusCode = 403;
        throw err;
      }

      if (current.status === 'Cancelled') {
        const err = new Error('This order is already cancelled.');
        err.statusCode = 400;
        throw err;
      }

      if (!CANCELLABLE_STATUSES.includes(current.status)) {
        const err = new Error(`Orders that are "${current.status}" can no longer be cancelled.`);
        err.statusCode = 400;
        throw err;
      }

      const itemsRes = await client.query(
        'SELECT * FROM order_items WHERE order_id = $1 ORDER BY id ASC',
        [current.id]
      );

      let stockRestored = current.stock_restored;
      if (!current.stock_restored) {
        for (const item of itemsRes.rows) {
          if (item.product_id) {
            await client.query(
              `UPDATE products
               SET stock_kg = stock_kg + $1,
                   is_available = TRUE
               WHERE id = $2`,
              [Number(item.quantity_kg), item.product_id]
            );
          }
        }
        stockRestored = true;
      }

      const updatedRes = await client.query(
        `UPDATE orders
         SET status = 'Cancelled', stock_restored = $1
         WHERE id = $2
         RETURNING *`,
        [stockRestored, current.id]
      );

      const cancelNotif = await createNotification(
        {
          type: 'order_cancelled',
          title: `Order Cancelled: ${current.order_code}`,
          message: `${current.customer_name} cancelled order ${current.order_code}. Stock has been restored.`,
          orderId: current.id,
          payload: {
            orderId: current.id,
            orderCode: current.order_code,
            customerName: current.customer_name,
            totalAmount: Number(current.total_amount),
            stockRestored: true,
            cancelledBy: isAdmin ? 'admin' : 'guest',
          },
        },
        client
      );

      return { orderRow: updatedRes.rows[0], itemRows: itemsRes.rows, cancelNotif };
    });

    const formatted = formatOrder(txResult.orderRow, txResult.itemRows);
    broadcastNotification(txResult.cancelNotif, 'notification:new');
    emitToAdmins('order:updated', formatted);

    return res.json({
      success: true,
      message: `Order ${formatted.orderCode} has been cancelled and stock has been restored.`,
      order: formatted,
    });
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  hashCancelToken,
  verifyCancelToken,
  formatOrder,
  hydrateOrder,
  placeOrder,
  getOrderById,
  lookupOrder,
  cancelGuestOrder,
};
