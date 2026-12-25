const express = require('express');
const { optionalAuth } = require('../middleware/auth.middleware');
const {
  placeOrder,
  getOrderById,
  lookupOrder,
  cancelGuestOrder,
} = require('../controllers/order.controller');

const router = express.Router();

// Guest shopping enabled — no student login required!
router.post('/', optionalAuth, placeOrder);
router.post('/lookup', lookupOrder);
router.get('/:id', optionalAuth, getOrderById);
router.patch('/:id/cancel', optionalAuth, cancelGuestOrder);

module.exports = router;
