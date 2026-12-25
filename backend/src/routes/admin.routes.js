const express = require('express');
const { authenticate } = require('../middleware/auth.middleware');
const { requireRole } = require('../middleware/role.middleware');
const { upload } = require('../middleware/upload.middleware');
const {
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
} = require('../controllers/admin.controller');

const router = express.Router();

router.use(authenticate, requireRole('admin'));

router.get('/dashboard', getDashboard);

router.get('/products', listInventory);
router.post('/products', upload.single('image'), createProduct);
router.put('/products/:id', upload.single('image'), updateProduct);
router.patch('/products/:id/stock', patchStockOrAvailability);
router.delete('/products/:id', deleteProduct);

router.get('/settings/threshold', getThresholdSetting);
router.put('/settings/threshold', updateThresholdSetting);

router.get('/orders', listOrders);
router.get('/orders/:id', getAdminOrder);
router.patch('/orders/:id/status', updateOrderStatus);

router.get('/notifications', listNotifications);
router.patch('/notifications/read-all', markAllNotificationsRead);
router.patch('/notifications/:id/read', markNotificationRead);

router.get('/messages', listContactMessages);

module.exports = router;
