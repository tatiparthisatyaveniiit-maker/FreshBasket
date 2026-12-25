const path = require('path');
const dotenv = require('dotenv');

dotenv.config({ path: path.resolve(__dirname, '../../.env') });

const env = {
  port: Number(process.env.PORT) || 5000,
  nodeEnv: process.env.NODE_ENV || 'development',
  clientUrl: process.env.CLIENT_URL || 'http://localhost:5173',
  databaseUrl: process.env.DATABASE_URL || '',
  dbSsl: process.env.DB_SSL === 'true' || (process.env.DATABASE_URL || '').includes('neon.tech') || (process.env.DATABASE_URL || '').includes('sslmode=require'),
  jwtSecret: process.env.JWT_SECRET || 'freshbasket-dev-secret-change-in-production',
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  expectedDeliveryTime: process.env.EXPECTED_DELIVERY_TIME || '5:00 PM',
  adminName: (process.env.ADMIN_NAME || '').trim(),
  adminEmail: (process.env.ADMIN_EMAIL || '').trim(),
  adminMobile: (process.env.ADMIN_MOBILE || '').trim(),
  adminPassword: process.env.ADMIN_PASSWORD || '',
  ownerNotificationEmail: (process.env.OWNER_NOTIFICATION_EMAIL || process.env.ADMIN_EMAIL || '').trim(),
  smtpHost: process.env.SMTP_HOST || 'smtp.gmail.com',
  smtpPort: Number(process.env.SMTP_PORT) || 587,
  smtpSecure: process.env.SMTP_SECURE === 'true',
  emailUser: process.env.EMAIL_USER || '',
  emailPass: process.env.EMAIL_PASS || '',
  emailFrom: process.env.EMAIL_FROM || 'FreshBasket <no-reply@freshbasket.com>',
  cloudinaryCloudName: process.env.CLOUDINARY_CLOUD_NAME || '',
  cloudinaryApiKey: process.env.CLOUDINARY_API_KEY || '',
  cloudinaryApiSecret: process.env.CLOUDINARY_API_SECRET || '',
  cloudinaryFolder: process.env.CLOUDINARY_FOLDER || 'freshbasket/products',
  defaultLowStockThreshold: Number(process.env.DEFAULT_LOW_STOCK_THRESHOLD) || 5,
};

module.exports = env;
