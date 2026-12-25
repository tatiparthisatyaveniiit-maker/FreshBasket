const express = require('express');
const cors = require('cors');
const path = require('path');
const env = require('./config/env');
const { uploadsDir } = require('./config/cloudinary');
const authRoutes = require('./routes/auth.routes');
const productRoutes = require('./routes/product.routes');
const orderRoutes = require('./routes/order.routes');
const adminRoutes = require('./routes/admin.routes');
const { notFoundHandler, errorHandler } = require('./middleware/error.middleware');

const app = express();

const allowedOrigins = env.clientUrl.split(',').map((u) => u.trim());
app.use(
  cors({
    origin: (origin, cb) => {
      if (!origin || allowedOrigins.includes(origin) || env.nodeEnv === 'development') {
        cb(null, true);
      } else {
        cb(new Error('Not allowed by CORS'));
      }
    },
    credentials: true,
  })
);

app.use(express.json({ limit: '5mb' }));
app.use(express.urlencoded({ extended: true }));

// Static local upload fallback directory
app.use('/uploads', express.static(path.resolve(uploadsDir)));
// Also serve bundled frontend public images if accessed via backend origin
app.use('/images', express.static(path.resolve(__dirname, '../../frontend/public/images')));

app.get('/api/health', (_req, res) => {
  res.json({
    success: true,
    service: 'FreshBasket API',
    timestamp: new Date().toISOString(),
  });
});

app.use('/api/auth', authRoutes);
app.use('/api/products', productRoutes);
app.use('/api/orders', orderRoutes);
app.use('/api/admin', adminRoutes);

app.use(notFoundHandler);
app.use(errorHandler);

module.exports = app;
