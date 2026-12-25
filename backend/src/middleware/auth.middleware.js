const jwt = require('jsonwebtoken');
const env = require('../config/env');
const { query } = require('../config/db');

async function authenticate(req, res, next) {
  try {
    const authHeader = req.headers.authorization || '';
    const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : null;

    if (!token) {
      return res.status(401).json({ success: false, message: 'Authentication required. Please log in.' });
    }

    const decoded = jwt.verify(token, env.jwtSecret);
    const result = await query(
      'SELECT id, name, email, mobile, role, address, city, pincode, created_at FROM users WHERE id = $1',
      [decoded.id]
    );

    if (result.rows.length === 0) {
      return res.status(401).json({ success: false, message: 'Account no longer exists.' });
    }

    req.user = result.rows[0];
    return next();
  } catch (err) {
    if (err.name === 'TokenExpiredError') {
      return res.status(401).json({ success: false, message: 'Session expired. Please log in again.' });
    }
    return res.status(401).json({ success: false, message: 'Invalid authentication token.' });
  }
}

async function optionalAuth(req, _res, next) {
  try {
    const authHeader = req.headers.authorization || '';
    const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : null;
    if (!token) return next();

    const decoded = jwt.verify(token, env.jwtSecret);
    const result = await query(
      'SELECT id, name, email, mobile, role, address, city, pincode FROM users WHERE id = $1',
      [decoded.id]
    );
    if (result.rows.length > 0) {
      req.user = result.rows[0];
    }
  } catch {
    // Ignore invalid optional token
  }
  return next();
}

module.exports = { authenticate, optionalAuth };
