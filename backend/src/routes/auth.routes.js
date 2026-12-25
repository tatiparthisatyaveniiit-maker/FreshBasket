const express = require('express');
const { authenticate } = require('../middleware/auth.middleware');
const { requireRole } = require('../middleware/role.middleware');
const {
  getAuthConfig,
  adminLogin,
  me,
  submitContact,
} = require('../controllers/auth.controller');

const router = express.Router();

router.get('/config', getAuthConfig);
router.post('/admin/login', adminLogin);
router.post('/login', adminLogin); // Admin-only; rejects non-admin accounts
router.post('/contact', submitContact);

router.get('/me', authenticate, requireRole('admin'), me);

module.exports = router;
