const nodemailer = require('nodemailer');
const env = require('../config/env');

let transporter = null;

function getTransporter() {
  if (!env.emailUser || !env.emailPass) {
    return null;
  }
  if (!transporter) {
    transporter = nodemailer.createTransport({
      host: env.smtpHost,
      port: env.smtpPort,
      secure: env.smtpSecure,
      auth: {
        user: env.emailUser,
        pass: env.emailPass,
      },
    });
  }
  return transporter;
}

function formatINR(value) {
  return `₹${Number(value).toLocaleString('en-IN', { maximumFractionDigits: 2 })}`;
}

function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

async function sendOwnerOrderEmail({ order, items }) {
  const client = getTransporter();
  if (!client) {
    console.log(
      `[Email skipped - SMTP not configured] New Order ${order.order_code} from ${order.customer_name} (${formatINR(order.total_amount)})`
    );
    return { sent: false, reason: 'smtp_not_configured' };
  }

  const rowsHtml = items
    .map(
      (item) => {
        const unit = (item.unit_label || 'kg') === 'pack' ? (Number(item.quantity_kg) === 1 ? 'PACK' : 'PACKS') : 'KG';
        return `
        <tr>
          <td style="padding:10px 12px;border-bottom:1px solid #e5e7eb;color:#111827;">${escapeHtml(item.product_name)}</td>
          <td style="padding:10px 12px;border-bottom:1px solid #e5e7eb;text-align:center;color:#374151;">${Number(item.quantity_kg)} ${unit}</td>
          <td style="padding:10px 12px;border-bottom:1px solid #e5e7eb;text-align:right;color:#111827;font-weight:600;">${formatINR(item.line_total)}</td>
        </tr>`;
      }
    )
    .join('');

  const html = `
    <div style="font-family:'Segoe UI',Arial,sans-serif;max-width:600px;margin:0 auto;background:#ffffff;border:1px solid #dcfce7;border-radius:14px;overflow:hidden;">
      <div style="background:#15803d;color:#ffffff;padding:24px 28px;">
        <p style="margin:0;font-size:12px;letter-spacing:0.12em;text-transform:uppercase;color:#fef08a;font-weight:700;">FreshBasket Owner Alert</p>
        <h1 style="margin:8px 0 0;font-size:22px;">NEW ORDER RECEIVED! (${order.order_code})</h1>
      </div>
      <div style="padding:24px 28px;">
        <div style="background:#f0fdf4;border:1px solid #bbf7d0;border-radius:10px;padding:16px;margin-bottom:20px;">
          <p style="margin:0 0 6px;color:#14532d;font-size:14px;"><strong>Customer:</strong> ${escapeHtml(order.customer_name)}</p>
          <p style="margin:0 0 6px;color:#14532d;font-size:14px;"><strong>Mobile:</strong> ${escapeHtml(order.customer_mobile)}</p>
          <p style="margin:0 0 6px;color:#14532d;font-size:14px;"><strong>Delivery Location:</strong> ${escapeHtml(order.delivery_address)}${order.city ? `, ${escapeHtml(order.city)}` : ''}${order.pincode ? ` - ${escapeHtml(order.pincode)}` : ''}</p>
          <p style="margin:0 0 6px;color:#14532d;font-size:14px;"><strong>Expected Delivery:</strong> ${escapeHtml(order.expected_delivery_time || env.expectedDeliveryTime || '5:00 PM')}</p>
          <p style="margin:0;color:#14532d;font-size:14px;"><strong>Payment:</strong> ${escapeHtml(order.payment_method)} | <strong>Status:</strong> ${escapeHtml(order.status)}</p>
          ${order.delivery_instructions ? `<p style="margin:6px 0 0;color:#166534;font-size:13px;"><strong>Instructions:</strong> ${escapeHtml(order.delivery_instructions)}</p>` : ''}
        </div>

        <table style="width:100%;border-collapse:collapse;font-size:14px;">
          <thead>
            <tr style="background:#f8fafc;">
              <th style="padding:10px 12px;text-align:left;color:#475569;border-bottom:2px solid #e2e8f0;">Item</th>
              <th style="padding:10px 12px;text-align:center;color:#475569;border-bottom:2px solid #e2e8f0;">Quantity</th>
              <th style="padding:10px 12px;text-align:right;color:#475569;border-bottom:2px solid #e2e8f0;">Amount</th>
            </tr>
          </thead>
          <tbody>
            ${rowsHtml}
          </tbody>
        </table>

        <div style="margin-top:18px;text-align:right;font-size:15px;">
          <p style="margin:4px 0;color:#64748b;">Subtotal: ${formatINR(order.subtotal)}</p>
          <p style="margin:4px 0;color:#64748b;">Delivery Fee: ${Number(order.delivery_fee) === 0 ? 'FREE' : formatINR(order.delivery_fee)}</p>
          <p style="margin:8px 0 0;font-size:20px;font-weight:700;color:#15803d;">Total: ${formatINR(order.total_amount)}</p>
        </div>
      </div>
      <div style="background:#f8fafc;padding:14px 28px;font-size:12px;color:#64748b;text-align:center;">
        Log in to your FreshBasket Admin Dashboard to accept and manage this order.
      </div>
    </div>
  `;

  try {
    await client.sendMail({
      from: env.emailFrom,
      to: env.ownerNotificationEmail,
      subject: `New Order Received! ${order.order_code} — ${formatINR(order.total_amount)} (${order.customer_name})`,
      html,
    });
    return { sent: true };
  } catch (err) {
    console.error('Failed to send owner order email:', err.message);
    return { sent: false, reason: err.message };
  }
}

async function sendLowStockEmail({ product, thresholdKg }) {
  const client = getTransporter();
  if (!client) {
    console.log(
      `[Email skipped - SMTP not configured] Low Stock: ${product.name} (${Number(product.stock_kg)} kg left)`
    );
    return { sent: false, reason: 'smtp_not_configured' };
  }

  try {
    await client.sendMail({
      from: env.emailFrom,
      to: env.ownerNotificationEmail,
      subject: `Low Stock Alert: ${product.name} (${Number(product.stock_kg)} KG remaining)`,
      html: `
        <div style="font-family:'Segoe UI',Arial,sans-serif;max-width:520px;margin:0 auto;border:1px solid #fde68a;border-radius:12px;overflow:hidden;">
          <div style="background:#ca8a04;color:#ffffff;padding:18px 24px;">
            <h2 style="margin:0;font-size:18px;">Low Stock Alert — FreshBasket</h2>
          </div>
          <div style="padding:20px 24px;color:#1f2937;">
            <p style="margin:0 0 10px;"><strong>${escapeHtml(product.name)}</strong> inventory is running low.</p>
            <p style="margin:0 0 6px;">Remaining stock: <strong>${Number(product.stock_kg)} ${escapeHtml((product.unit_label || 'kg').toUpperCase())}</strong></p>
            <p style="margin:0 0 6px;">Configured threshold: <strong>${thresholdKg}</strong></p>
            <p style="margin:0;">Status: <strong>${Number(product.stock_kg) <= 0 ? 'Marked Unavailable (Out of Stock)' : 'Low Stock Warning'}</strong></p>
          </div>
        </div>
      `,
    });
    return { sent: true };
  } catch (err) {
    console.error('Failed to send low stock email:', err.message);
    return { sent: false, reason: err.message };
  }
}

function isSmtpConfigured() {
  return Boolean(env.emailUser && env.emailPass);
}

module.exports = {
  sendOwnerOrderEmail,
  sendLowStockEmail,
  isSmtpConfigured,
};
