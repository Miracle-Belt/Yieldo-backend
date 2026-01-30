import jwt from 'jsonwebtoken';
import config from '../config/index.js';
import pool from '../db/connection.js';

/**
 * Verify JWT token from Authorization header
 */
export function authenticateToken(req, res, next) {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) {
    return res.status(401).json({ error: 'No token provided' });
  }

  jwt.verify(token, config.jwtSecret, (err, user) => {
    if (err) {
      return res.status(403).json({ error: 'Invalid token' });
    }
    req.user = user;
    next();
  });
}

/**
 * Optional auth - doesn't fail if no token
 */
export function optionalAuth(req, res, next) {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (token) {
    jwt.verify(token, config.jwtSecret, (err, user) => {
      if (!err) {
        req.user = user;
      }
    });
  }
  next();
}

/**
 * Require admin role
 */
export function requireAdmin(req, res, next) {
  if (!req.user) {
    return res.status(401).json({ error: 'Authentication required' });
  }

  if (req.user.type !== 'admin') {
    return res.status(403).json({ error: 'Admin access required' });
  }

  next();
}

/**
 * Require partner role (Lagoon or curator)
 */
export async function requirePartner(req, res, next) {
  if (!req.user) {
    return res.status(401).json({ error: 'Authentication required' });
  }

  if (req.user.type !== 'partner' && req.user.type !== 'admin') {
    return res.status(403).json({ error: 'Partner access required' });
  }

  // Verify partner exists
  if (req.user.partnerId) {
    try {
      const result = await pool.query(
        'SELECT id, name FROM partners WHERE id = $1',
        [req.user.partnerId]
      );

      if (result.rows.length === 0) {
        return res.status(403).json({ error: 'Invalid partner' });
      }

      req.partner = result.rows[0];
    } catch (error) {
      return res.status(500).json({ error: 'Failed to verify partner' });
    }
  }

  next();
}
