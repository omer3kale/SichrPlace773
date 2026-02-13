const jwt = require('jsonwebtoken');

/**
 * @typedef {import('express').Request & { user?: { userId: string; role?: string } }} AuthenticatedRequest
 */

const JWT_SECRET = process.env.JWT_SECRET || 'dev-secret-key-change-in-production';

/**
 * Middleware: Verify JWT from cookie and attach user info to req
 * Reads 'auth_token' cookie, verifies signature and expiry.
 * Sets req.user = { userId, role } if valid.
 * Returns 401 if missing or invalid.
 *
 * @param {AuthenticatedRequest} req
 * @param {import('express').Response} res
 * @param {import('express').NextFunction} next
 *
 * @example
 * app.get('/api/favorites', authenticateToken, handler)
 */
function authenticateToken(req, res, next) {
  const token = req.cookies?.auth_token;

  if (!token) {
    return res.status(401).json({
      error: 'Unauthorized',
    });
  }

  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    req.user = { userId: decoded.userId, role: decoded.role };
    next();
  } catch (error) {
    return res.status(401).json({
      error: 'Unauthorized',
    });
  }
}

/**
 * Middleware factory: Require a specific role.
 * Returns middleware that checks req.user.role === role.
 * Returns 403 if role doesn't match.
 *
 * @param {string} role - Required role (e.g., 'admin', 'landlord')
 * @returns {(req: AuthenticatedRequest, res: import('express').Response, next: import('express').NextFunction) => void} Express middleware
 *
 * @example
 * app.get('/api/admin/users', authenticateToken, requireRole('admin'), handler)
 */
function requireRole(role) {
  return (/** @type {AuthenticatedRequest} */ req, res, next) => {
    if (!req.user || req.user.role !== role) {
      return res.status(403).json({
        error: 'Forbidden',
      });
    }
    next();
  };
}

module.exports = { authenticateToken, requireRole };
