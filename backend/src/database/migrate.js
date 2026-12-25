const fs = require('fs');
const path = require('path');
const { pool } = require('../config/db');
const env = require('../config/env');

async function migrate() {
  const schemaPath = path.resolve(__dirname, './schema.sql');
  const sql = fs.readFileSync(schemaPath, 'utf8');

  console.log('Running FreshBasket database schema migration...');
  await pool.query(sql);

  // Ensure default shop settings exist
  await pool.query(
    `INSERT INTO shop_settings (key, value)
     VALUES ('low_stock_threshold', $1::jsonb)
     ON CONFLICT (key) DO NOTHING`,
    [JSON.stringify({ thresholdKg: env.defaultLowStockThreshold })]
  );

  console.log('Database migration completed successfully.');
}

if (require.main === module) {
  migrate()
    .then(() => pool.end())
    .catch((err) => {
      console.error('Migration failed:', err);
      pool.end().finally(() => process.exit(1));
    });
}

module.exports = migrate;
