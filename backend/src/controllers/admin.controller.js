const { query, withTransaction } = require('../config/db');
const { uploadProductImage, deleteProductImage, isCloudinaryConfigured } = require('../config/cloudinary');
const { emitToUser, emitToAdmins } = require('../config/socket');
const {
  getLowStockThreshold,
  createNotification,
  broadcastNotification,
} = require('../services/notification.service');
const { sendLowStockEmail } = require('../services/email.service');
const { slugify, sanitizePositiveNumber, sanitizeNonNegativeNumber } = require('../utils/validators');
const { formatProduct } = require('./product.controller');
const { formatOrder, hydrateOrder } = require('./order.controller');

const VALID_STATUSES = [
  'Pending',
  'Accepted',
  'Preparing',
  'Out for Delivery',
  'Delivered',
  'Cancelled',
];

async function getDashboard(_req, res, next) {
  try {
    const thresholdKg = await getLowStockThreshold();

    const [
      productStatsRes,
      orderStatsRes,
      revenueRes,
      statusRes,
      lowStockRes,
      recentOrdersRes,
      unreadRes,
    ] = await Promise.all([
      query(
        `SELECT COUNT(*)::int AS total_products,
                COALESCE(SUM(stock_kg), 0)::numeric AS total_stock_kg,
                COUNT(*) FILTER (WHERE stock_kg <= 0 OR is_available = FALSE)::int AS out_of_stock_count,
                COUNT(*) FILTER (WHERE stock_kg > 0 AND stock_kg <= $1 AND is_available = TRUE)::int AS low_stock_count
         FROM products`,
        [thresholdKg]
      ),
      query(
        `SELECT COUNT(*)::int AS total_orders,
                COUNT(*) FILTER (WHERE status = 'Pending')::int AS pending_orders,
                COUNT(*) FILTER (WHERE status = 'Delivered')::int AS completed_orders,
                COUNT(*) FILTER (WHERE status = 'Cancelled')::int AS cancelled_orders,
                COALESCE(SUM(total_amount) FILTER (WHERE status != 'Cancelled'), 0)::numeric AS total_sales
         FROM orders`
      ),
      query(
        `SELECT TO_CHAR(d.day, 'DD Mon') AS label,
                d.day::date AS date,
                COALESCE(SUM(o.total_amount) FILTER (WHERE o.status != 'Cancelled'), 0)::numeric AS revenue,
                COUNT(o.id) FILTER (WHERE o.status != 'Cancelled')::int AS orders
         FROM generate_series(CURRENT_DATE - INTERVAL '6 days', CURRENT_DATE, '1 day') AS d(day)
         LEFT JOIN orders o ON DATE(o.created_at) = d.day::date
         GROUP BY d.day
         ORDER BY d.day ASC`
      ),
      query(
        `SELECT status, COUNT(*)::int AS count
         FROM orders
         GROUP BY status`
      ),
      query(
        `SELECT id, name, slug, description, category, price_per_kg, stock_kg, unit_label, image_url, origin, is_available, is_featured, created_at, updated_at
         FROM products
         WHERE stock_kg <= $1 OR is_available = FALSE
         ORDER BY stock_kg ASC, name ASC`,
        [thresholdKg]
      ),
      query(
        `SELECT * FROM orders ORDER BY created_at DESC LIMIT 6`
      ),
      query(
        `SELECT COUNT(*)::int AS count FROM notifications WHERE is_read = FALSE`
      ),
    ]);

    const recentIds = recentOrdersRes.rows.map((o) => o.id);
    const itemsMap = new Map();
    if (recentIds.length > 0) {
      const itemsRes = await query(
        'SELECT * FROM order_items WHERE order_id = ANY($1::int[]) ORDER BY id ASC',
        [recentIds]
      );
      for (const item of itemsRes.rows) {
        if (!itemsMap.has(item.order_id)) itemsMap.set(item.order_id, []);
        itemsMap.get(item.order_id).push(item);
      }
    }

    const ps = productStatsRes.rows[0];
    const os = orderStatsRes.rows[0];

    return res.json({
      success: true,
      stats: {
        totalProducts: ps.total_products,
        totalStockKg: Number(ps.total_stock_kg),
        lowStockCount: ps.low_stock_count,
        outOfStockCount: ps.out_of_stock_count,
        totalOrders: os.total_orders,
        pendingOrders: os.pending_orders,
        completedOrders: os.completed_orders,
        cancelledOrders: os.cancelled_orders,
        totalSales: Number(os.total_sales),
        unreadNotifications: unreadRes.rows[0].count,
        thresholdKg,
        cloudinaryEnabled: isCloudinaryConfigured,
      },
      revenueByDay: revenueRes.rows.map((r) => ({
        label: r.label,
        date: r.date,
        revenue: Number(r.revenue),
        orders: r.orders,
      })),
      statusBreakdown: statusRes.rows.map((s) => ({
        status: s.status,
        count: s.count,
      })),
      lowStockProducts: lowStockRes.rows.map((p) => formatProduct(p, thresholdKg)),
      recentOrders: recentOrdersRes.rows.map((o) => formatOrder(o, itemsMap.get(o.id) || [])),
    });
  } catch (err) {
    return next(err);
  }
}

async function listInventory(req, res, next) {
  try {
    const { search = '', category = '', stockStatus = 'all' } = req.query;
    const thresholdKg = await getLowStockThreshold();

    const conditions = [];
    const params = [];

    if (search.trim()) {
      params.push(`%${search.trim().toLowerCase()}%`);
      conditions.push(`(LOWER(name) LIKE $${params.length} OR LOWER(category) LIKE $${params.length})`);
    }
    if (category.trim() && category.trim().toLowerCase() !== 'all') {
      params.push(category.trim());
      conditions.push(`LOWER(category) = LOWER($${params.length})`);
    }
    if (stockStatus === 'low') {
      params.push(thresholdKg);
      conditions.push(`stock_kg > 0 AND stock_kg <= $${params.length}`);
    } else if (stockStatus === 'out') {
      conditions.push(`stock_kg <= 0 OR is_available = FALSE`);
    } else if (stockStatus === 'in') {
      conditions.push(`is_available = TRUE AND stock_kg > 0`);
    }

    const where = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
    const result = await query(
      `SELECT * FROM products ${where} ORDER BY stock_kg ASC, name ASC`,
      params
    );

    const catRes = await query('SELECT DISTINCT category FROM products ORDER BY category ASC');

    return res.json({
      success: true,
      thresholdKg,
      categories: catRes.rows.map((r) => r.category),
      products: result.rows.map((r) => formatProduct(r, thresholdKg)),
    });
  } catch (err) {
    return next(err);
  }
}

async function createProduct(req, res, next) {
  try {
    const {
      name,
      description,
      category,
      pricePerKg,
      stockKg,
      unitLabel = 'kg',
      origin = '',
      isAvailable = 'true',
      isFeatured = 'false',
      imageUrl: bodyImageUrl = '',
    } = req.body || {};

    const normalizedUnit = String(unitLabel).toLowerCase() === 'pack' ? 'pack' : 'kg';

    if (!name || String(name).trim().length < 2) {
      return res.status(400).json({ success: false, message: 'Product name is required.' });
    }
    if (!description || String(description).trim().length < 5) {
      return res.status(400).json({ success: false, message: 'Product description is required.' });
    }
    if (!category || String(category).trim().length < 2) {
      return res.status(400).json({ success: false, message: 'Product category is required.' });
    }

    const price = sanitizePositiveNumber(pricePerKg);
    if (!price) {
      return res.status(400).json({ success: false, message: 'Price per kg must be a positive number.' });
    }
    const stock = sanitizeNonNegativeNumber(stockKg);
    if (stock === null) {
      return res.status(400).json({ success: false, message: 'Available stock must be 0 or greater.' });
    }

    let finalImageUrl = String(bodyImageUrl || '').trim();
    let finalPublicId = null;

    if (req.file) {
      const uploaded = await uploadProductImage(req.file);
      finalImageUrl = uploaded.url;
      finalPublicId = uploaded.publicId;
    }

    if (!finalImageUrl) {
      finalImageUrl = '/images/apple.jpg';
    }

    const baseSlug = slugify(name);
    let slug = baseSlug || `fruit-${Date.now()}`;
    const existingSlug = await query('SELECT id FROM products WHERE slug = $1', [slug]);
    if (existingSlug.rows.length > 0) {
      slug = `${baseSlug}-${Date.now().toString().slice(-4)}`;
    }

    const availableBool =
      stock <= 0 ? false : String(isAvailable).toLowerCase() !== 'false';
    const featuredBool = String(isFeatured).toLowerCase() === 'true';

    const result = await query(
      `INSERT INTO products (
         name, slug, description, category, price_per_kg, stock_kg, unit_label,
         image_url, image_public_id, origin, is_available, is_featured
       )
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12)
       RETURNING *`,
      [
        name.trim(),
        slug,
        description.trim(),
        category.trim(),
        price,
        stock,
        normalizedUnit,
        finalImageUrl,
        finalPublicId,
        String(origin || '').trim(),
        availableBool,
        featuredBool,
      ]
    );

    const thresholdKg = await getLowStockThreshold();
    const product = formatProduct(result.rows[0], thresholdKg);

    if (stock <= thresholdKg) {
      const notif = await createNotification({
        type: 'low_stock',
        title: stock <= 0 ? `Out of Stock: ${product.name}` : `Low Stock Alert: ${product.name}`,
        message:
          stock <= 0
            ? `${product.name} was added with 0 kg stock and marked unavailable.`
            : `${product.name} has ${stock} kg left (below threshold of ${thresholdKg} kg).`,
        productId: product.id,
        payload: { productId: product.id, productName: product.name, stockKg: stock, thresholdKg },
      });
      broadcastNotification(notif, 'notification:new');
    }

    return res.status(201).json({
      success: true,
      message: `${product.name} added to inventory.`,
      product,
    });
  } catch (err) {
    return next(err);
  }
}

async function updateProduct(req, res, next) {
  try {
    const productId = Number(req.params.id);
    const existingRes = await query('SELECT * FROM products WHERE id = $1', [productId]);
    if (existingRes.rows.length === 0) {
      return res.status(404).json({ success: false, message: 'Product not found.' });
    }
    const existing = existingRes.rows[0];

    const {
      name = existing.name,
      description = existing.description,
      category = existing.category,
      pricePerKg = existing.price_per_kg,
      stockKg = existing.stock_kg,
      unitLabel = existing.unit_label || 'kg',
      origin = existing.origin || '',
      isAvailable = existing.is_available,
      isFeatured = existing.is_featured,
      imageUrl: bodyImageUrl,
    } = req.body || {};

    const normalizedUnit = String(unitLabel).toLowerCase() === 'pack' ? 'pack' : 'kg';

    const price = sanitizePositiveNumber(pricePerKg);
    if (!price) {
      return res.status(400).json({ success: false, message: 'Price per kg must be greater than zero.' });
    }
    const stock = sanitizeNonNegativeNumber(stockKg);
    if (stock === null) {
      return res.status(400).json({ success: false, message: 'Stock quantity cannot be negative.' });
    }

    let finalImageUrl = bodyImageUrl ? String(bodyImageUrl).trim() : existing.image_url;
    let finalPublicId = existing.image_public_id;

    if (req.file) {
      const uploaded = await uploadProductImage(req.file);
      if (existing.image_public_id) {
        await deleteProductImage(existing.image_public_id);
      }
      finalImageUrl = uploaded.url;
      finalPublicId = uploaded.publicId;
    }

    const requestedAvailable = String(isAvailable).toLowerCase() !== 'false';
    const availableBool = stock <= 0 ? false : requestedAvailable;
    const featuredBool = String(isFeatured).toLowerCase() === 'true';

    const result = await query(
      `UPDATE products
       SET name = $1, description = $2, category = $3, price_per_kg = $4,
           stock_kg = $5, unit_label = $6, image_url = $7, image_public_id = $8,
           origin = $9, is_available = $10, is_featured = $11
       WHERE id = $12
       RETURNING *`,
      [
        name.trim(),
        description.trim(),
        category.trim(),
        price,
        stock,
        normalizedUnit,
        finalImageUrl,
        finalPublicId,
        String(origin || '').trim(),
        availableBool,
        featuredBool,
        productId,
      ]
    );

    const thresholdKg = await getLowStockThreshold();
    const product = formatProduct(result.rows[0], thresholdKg);

    // Emit low stock alert if stock crossed below threshold
    if (stock <= thresholdKg && Number(existing.stock_kg) > stock) {
      const notif = await createNotification({
        type: 'low_stock',
        title: stock <= 0 ? `Out of Stock: ${product.name}` : `Low Stock Alert: ${product.name}`,
        message:
          stock <= 0
            ? `${product.name} reached 0 kg and was automatically marked unavailable.`
            : `${product.name} has only ${stock} kg left (threshold: ${thresholdKg} kg).`,
        productId: product.id,
        payload: { productId: product.id, productName: product.name, stockKg: stock, thresholdKg },
      });
      broadcastNotification(notif, 'notification:new');
      emitToAdmins('inventory:low_stock', notif.payload);
      sendLowStockEmail({ product: result.rows[0], thresholdKg }).catch(() => {});
    }

    return res.json({
      success: true,
      message: `${product.name} updated successfully.`,
      product,
    });
  } catch (err) {
    return next(err);
  }
}

async function patchStockOrAvailability(req, res, next) {
  try {
    const productId = Number(req.params.id);
    const existingRes = await query('SELECT * FROM products WHERE id = $1', [productId]);
    if (existingRes.rows.length === 0) {
      return res.status(404).json({ success: false, message: 'Product not found.' });
    }
    const existing = existingRes.rows[0];
    const hasStock = req.body.stockKg !== undefined;
    const hasAvailability = req.body.isAvailable !== undefined;

    const newStock = hasStock ? sanitizeNonNegativeNumber(req.body.stockKg) : Number(existing.stock_kg);
    if (newStock === null) {
      return res.status(400).json({ success: false, message: 'Stock must be 0 or greater.' });
    }

    let newAvailable = hasAvailability ? Boolean(req.body.isAvailable) : existing.is_available;
    if (newStock <= 0) {
      newAvailable = false;
    } else if (hasStock && Number(existing.stock_kg) === 0 && !hasAvailability) {
      newAvailable = true;
    }

    const result = await query(
      `UPDATE products SET stock_kg = $1, is_available = $2 WHERE id = $3 RETURNING *`,
      [newStock, newAvailable, productId]
    );

    const thresholdKg = await getLowStockThreshold();
    const product = formatProduct(result.rows[0], thresholdKg);

    return res.json({
      success: true,
      message: `${product.name} updated.`,
      product,
    });
  } catch (err) {
    return next(err);
  }
}

async function deleteProduct(req, res, next) {
  try {
    const productId = Number(req.params.id);
    const result = await query(
      'DELETE FROM products WHERE id = $1 RETURNING id, name, image_public_id',
      [productId]
    );
    if (result.rows.length === 0) {
      return res.status(404).json({ success: false, message: 'Product not found.' });
    }

    const removed = result.rows[0];
    if (removed.image_public_id) {
      await deleteProductImage(removed.image_public_id);
    }

    return res.json({
      success: true,
      message: `${removed.name} deleted from inventory.`,
    });
  } catch (err) {
    return next(err);
  }
}

async function getThresholdSetting(_req, res, next) {
  try {
    const thresholdKg = await getLowStockThreshold();
    return res.json({ success: true, thresholdKg });
  } catch (err) {
    return next(err);
  }
}

async function updateThresholdSetting(req, res, next) {
  try {
    const thresholdKg = sanitizePositiveNumber(req.body?.thresholdKg);
    if (!thresholdKg) {
      return res.status(400).json({ success: false, message: 'Threshold must be greater than 0 kg.' });
    }

    await query(
      `INSERT INTO shop_settings (key, value)
       VALUES ('low_stock_threshold', $1::jsonb)
       ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value, updated_at = NOW()`,
      [JSON.stringify({ thresholdKg })]
    );

    return res.json({
      success: true,
      message: `Low-stock alert threshold updated to ${thresholdKg} kg.`,
      thresholdKg,
    });
  } catch (err) {
    return next(err);
  }
}

async function listOrders(req, res, next) {
  try {
    const { status = 'all', search = '' } = req.query;
    const conditions = [];
    const params = [];

    if (status && status !== 'all') {
      params.push(status);
      conditions.push(`status = $${params.length}`);
    }

    if (search.trim()) {
      params.push(`%${search.trim().toLowerCase()}%`);
      conditions.push(
        `(LOWER(order_code) LIKE $${params.length} OR LOWER(customer_name) LIKE $${params.length} OR LOWER(customer_mobile) LIKE $${params.length})`
      );
    }

    const where = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
    const ordersRes = await query(
      `SELECT * FROM orders ${where} ORDER BY created_at DESC`,
      params
    );

    if (ordersRes.rows.length === 0) {
      return res.json({ success: true, orders: [] });
    }

    const orderIds = ordersRes.rows.map((o) => o.id);
    const itemsRes = await query(
      'SELECT * FROM order_items WHERE order_id = ANY($1::int[]) ORDER BY id ASC',
      [orderIds]
    );

    const grouped = new Map();
    for (const item of itemsRes.rows) {
      if (!grouped.has(item.order_id)) grouped.set(item.order_id, []);
      grouped.get(item.order_id).push(item);
    }

    return res.json({
      success: true,
      orders: ordersRes.rows.map((o) => formatOrder(o, grouped.get(o.id) || [])),
    });
  } catch (err) {
    return next(err);
  }
}

async function getAdminOrder(req, res, next) {
  try {
    const { id } = req.params;
    const isNumeric = /^\d+$/.test(id);
    const resOrder = await query(
      `SELECT * FROM orders WHERE ${isNumeric ? 'id = $1' : 'order_code = UPPER($1)'}`,
      [isNumeric ? Number(id) : id]
    );
    if (resOrder.rows.length === 0) {
      return res.status(404).json({ success: false, message: 'Order not found.' });
    }
    const order = await hydrateOrder(resOrder.rows[0]);
    return res.json({ success: true, order });
  } catch (err) {
    return next(err);
  }
}

async function updateOrderStatus(req, res, next) {
  try {
    const orderId = Number(req.params.id);
    const { status: newStatus } = req.body || {};

    if (!VALID_STATUSES.includes(newStatus)) {
      return res.status(400).json({
        success: false,
        message: `Invalid status. Allowed: ${VALID_STATUSES.join(', ')}`,
      });
    }

    const txResult = await withTransaction(async (client) => {
      const orderRes = await client.query(
        'SELECT * FROM orders WHERE id = $1 FOR UPDATE',
        [orderId]
      );
      if (orderRes.rows.length === 0) {
        const err = new Error('Order not found.');
        err.statusCode = 404;
        throw err;
      }

      const current = orderRes.rows[0];
      if (current.status === 'Delivered' && newStatus !== 'Delivered') {
        const err = new Error('Delivered orders cannot be modified.');
        err.statusCode = 400;
        throw err;
      }
      if (current.status === 'Cancelled' && newStatus !== 'Cancelled') {
        const err = new Error('Cancelled orders cannot be re-opened.');
        err.statusCode = 400;
        throw err;
      }

      const itemsRes = await client.query(
        'SELECT * FROM order_items WHERE order_id = $1 ORDER BY id ASC',
        [orderId]
      );

      let stockRestored = current.stock_restored;
      let cancelNotif = null;

      // Restore inventory safely when cancelling
      if (newStatus === 'Cancelled' && !current.stock_restored) {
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

        cancelNotif = await createNotification(
          {
            type: 'order_cancelled',
            title: `Order Cancelled: ${current.order_code}`,
            message: `Order ${current.order_code} was cancelled and stock has been restored automatically.`,
            orderId: current.id,
            payload: {
              orderId: current.id,
              orderCode: current.order_code,
              customerName: current.customer_name,
              totalAmount: Number(current.total_amount),
              stockRestored: true,
            },
          },
          client
        );
      }

      const updatedRes = await client.query(
        `UPDATE orders
         SET status = $1, stock_restored = $2
         WHERE id = $3
         RETURNING *`,
        [newStatus, stockRestored, orderId]
      );

      return { orderRow: updatedRes.rows[0], itemRows: itemsRes.rows, cancelNotif };
    });

    const formatted = formatOrder(txResult.orderRow, txResult.itemRows);

    if (txResult.cancelNotif) {
      broadcastNotification(txResult.cancelNotif, 'notification:new');
    }

    emitToAdmins('order:updated', formatted);
    if (formatted.userId) {
      emitToUser(formatted.userId, 'order:status', {
        orderId: formatted.id,
        orderCode: formatted.orderCode,
        status: formatted.status,
      });
    }

    return res.json({
      success: true,
      message:
        newStatus === 'Cancelled'
          ? `Order ${formatted.orderCode} cancelled and inventory restored.`
          : `Order ${formatted.orderCode} marked as ${newStatus}.`,
      order: formatted,
    });
  } catch (err) {
    return next(err);
  }
}

async function listNotifications(req, res, next) {
  try {
    const { filter = 'all', limit = '50' } = req.query;
    const conditions = [];
    const params = [];

    if (filter === 'unread') {
      conditions.push('is_read = FALSE');
    } else if (['new_order', 'low_stock', 'order_cancelled'].includes(filter)) {
      params.push(filter);
      conditions.push(`type = $${params.length}`);
    }

    const where = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
    const safeLimit = Math.min(Math.max(Number(limit) || 50, 1), 200);
    params.push(safeLimit);

    const [listRes, unreadRes] = await Promise.all([
      query(
        `SELECT id, type, title, message, order_id, product_id, payload, is_read, created_at
         FROM notifications
         ${where}
         ORDER BY created_at DESC
         LIMIT $${params.length}`,
        params
      ),
      query('SELECT COUNT(*)::int AS count FROM notifications WHERE is_read = FALSE'),
    ]);

    return res.json({
      success: true,
      unreadCount: unreadRes.rows[0].count,
      notifications: listRes.rows,
    });
  } catch (err) {
    return next(err);
  }
}

async function markNotificationRead(req, res, next) {
  try {
    const id = Number(req.params.id);
    const result = await query(
      `UPDATE notifications SET is_read = TRUE WHERE id = $1
       RETURNING id, type, title, message, order_id, product_id, payload, is_read, created_at`,
      [id]
    );
    if (result.rows.length === 0) {
      return res.status(404).json({ success: false, message: 'Notification not found.' });
    }
    const unreadRes = await query('SELECT COUNT(*)::int AS count FROM notifications WHERE is_read = FALSE');
    return res.json({
      success: true,
      notification: result.rows[0],
      unreadCount: unreadRes.rows[0].count,
    });
  } catch (err) {
    return next(err);
  }
}

async function markAllNotificationsRead(_req, res, next) {
  try {
    await query('UPDATE notifications SET is_read = TRUE WHERE is_read = FALSE');
    return res.json({ success: true, message: 'All notifications marked as read.', unreadCount: 0 });
  } catch (err) {
    return next(err);
  }
}

async function listContactMessages(_req, res, next) {
  try {
    const result = await query('SELECT * FROM contact_messages ORDER BY created_at DESC LIMIT 50');
    return res.json({ success: true, messages: result.rows });
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  getDashboard,
  listInventory,
  createProduct,
  updateProduct,
  patchStockOrAvailability,
  deleteProduct,
  getThresholdSetting,
  updateThresholdSetting,
  listOrders,
  getAdminOrder,
  updateOrderStatus,
  listNotifications,
  markNotificationRead,
  markAllNotificationsRead,
  listContactMessages,
};
