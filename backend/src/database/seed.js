const bcrypt = require('bcrypt');
const { pool } = require('../config/db');
const env = require('../config/env');

async function seedAdmin() {
  const required = [
    ['ADMIN_NAME', env.adminName],
    ['ADMIN_EMAIL', env.adminEmail],
    ['ADMIN_MOBILE', env.adminMobile],
    ['ADMIN_PASSWORD', env.adminPassword],
  ];

  const missing = required.filter(([, value]) => !value || !String(value).trim()).map(([key]) => key);
  if (missing.length > 0) {
    throw new Error(
      `Missing required admin environment variable(s) in backend/.env: ${missing.join(', ')}`
    );
  }

  const normalizedEmail = env.adminEmail.toLowerCase();

  // Check if an account with this email already exists — never duplicate or overwrite password
  const existingRes = await pool.query(
    'SELECT id, email, role FROM users WHERE LOWER(email) = $1 LIMIT 1',
    [normalizedEmail]
  );

  if (existingRes.rows.length > 0) {
    const existing = existingRes.rows[0];
    if (existing.role === 'admin') {
      console.log(`Admin account already exists for ${existing.email} (id=${existing.id}). Password preserved.`);
      return { created: false, id: existing.id };
    }
    throw new Error(
      `An existing non-admin account already uses ${existing.email}. Aborting admin seed to avoid overwriting it.`
    );
  }

  const passwordHash = await bcrypt.hash(env.adminPassword, 10);
  const insertRes = await pool.query(
    `INSERT INTO users (name, email, mobile, password_hash, role)
     VALUES ($1, $2, $3, $4, 'admin')
     RETURNING id, email`,
    [env.adminName, normalizedEmail, env.adminMobile, passwordHash]
  );

  console.log(`Admin account created successfully for ${insertRes.rows[0].email} (id=${insertRes.rows[0].id}).`);
  return { created: true, id: insertRes.rows[0].id };
}

async function seed() {
  console.log('Seeding FreshBasket admin account from environment variables...');
  await seedAdmin();

  // Ensure default low-stock threshold setting exists without overwriting existing configuration
  await pool.query(
    `INSERT INTO shop_settings (key, value)
     VALUES ('low_stock_threshold', $1::jsonb)
     ON CONFLICT (key) DO NOTHING`,
    [JSON.stringify({ thresholdKg: env.defaultLowStockThreshold })]
  );

  console.log('FreshBasket seed complete.');
}

if (require.main === module) {
  seed()
    .then(() => pool.end())
    .catch((err) => {
      console.error('Seed failed:', err.message);
      pool.end().finally(() => process.exit(1));
    });
}

module.exports = seed;
