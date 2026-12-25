const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const { query } = require('../config/db');
const env = require('../config/env');
const { isValidEmail } = require('../utils/validators');

function signAdminToken(user) {
  return jwt.sign(
    { id: user.id, email: user.email, role: user.role },
    env.jwtSecret,
    { expiresIn: env.jwtExpiresIn }
  );
}

function publicAdminUser(row) {
  return {
    id: row.id,
    name: row.name,
    email: row.email,
    mobile: row.mobile || '',
    role: row.role,
    createdAt: row.created_at,
  };
}

async function getAuthConfig(_req, res) {
  return res.json({
    success: true,
    expectedDeliveryTime: env.expectedDeliveryTime,
  });
}

async function adminLogin(req, res, next) {
  try {
    const { email, password } = req.body || {};

    if (!isValidEmail(email)) {
      return res.status(400).json({ success: false, message: 'Please enter a valid admin email address.' });
    }
    if (!password || typeof password !== 'string') {
      return res.status(400).json({ success: false, message: 'Please enter your password.' });
    }

    const normalizedEmail = email.trim().toLowerCase();
    const result = await query(
      `SELECT id, name, email, mobile, password_hash, role, created_at
       FROM users WHERE LOWER(email) = $1`,
      [normalizedEmail]
    );

    if (result.rows.length === 0) {
      return res.status(401).json({ success: false, message: 'Invalid admin email or password.' });
    }

    const row = result.rows[0];
    if (row.role !== 'admin') {
      return res.status(403).json({
        success: false,
        message: 'Student login is not required. Only authorized admin accounts can sign in.',
      });
    }

    const valid = await bcrypt.compare(password, row.password_hash);
    if (!valid) {
      return res.status(401).json({ success: false, message: 'Invalid admin email or password.' });
    }

    const user = publicAdminUser(row);
    const token = signAdminToken(user);

    return res.json({
      success: true,
      message: 'Signed in to Admin Console.',
      token,
      user,
    });
  } catch (err) {
    return next(err);
  }
}

async function me(req, res) {
  return res.json({
    success: true,
    user: publicAdminUser(req.user),
  });
}

async function submitContact(req, res, next) {
  try {
    const { name, email, mobile = '', subject = '', message } = req.body || {};
    if (!name || String(name).trim().length < 2) {
      return res.status(400).json({ success: false, message: 'Please enter your name.' });
    }
    if (!isValidEmail(email)) {
      return res.status(400).json({ success: false, message: 'Please enter a valid email address.' });
    }
    if (!message || String(message).trim().length < 8) {
      return res.status(400).json({ success: false, message: 'Please write a message (at least 8 characters).' });
    }

    await query(
      `INSERT INTO contact_messages (name, email, mobile, subject, message)
       VALUES ($1, $2, $3, $4, $5)`,
      [name.trim(), email.trim().toLowerCase(), String(mobile).trim(), String(subject).trim(), message.trim()]
    );

    return res.status(201).json({
      success: true,
      message: 'Thanks for reaching out! Our team will respond shortly.',
    });
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  getAuthConfig,
  adminLogin,
  me,
  submitContact,
};
