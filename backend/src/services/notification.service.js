const { query } = require('../config/db');
const { emitToAdmins } = require('../config/socket');
const env = require('../config/env');

async function getLowStockThreshold(client = null) {
  const runner = client || { query };
  const res = await runner.query(
    "SELECT value FROM shop_settings WHERE key = 'low_stock_threshold'"
  );
  if (res.rows.length === 0) return env.defaultLowStockThreshold;
  return Number(res.rows[0].value?.thresholdKg ?? env.defaultLowStockThreshold);
}

async function createNotification(
  { type, title, message, orderId = null, productId = null, payload = {} },
  client = null
) {
  const runner = client || { query };
  const res = await runner.query(
    `INSERT INTO notifications (type, title, message, order_id, product_id, payload)
     VALUES ($1, $2, $3, $4, $5, $6::jsonb)
     RETURNING id, type, title, message, order_id, product_id, payload, is_read, created_at`,
    [type, title, message, orderId, productId, JSON.stringify(payload)]
  );
  return res.rows[0];
}

function broadcastNotification(notification, eventName = 'notification:new') {
  emitToAdmins(eventName, notification);
}

module.exports = {
  getLowStockThreshold,
  createNotification,
  broadcastNotification,
};
