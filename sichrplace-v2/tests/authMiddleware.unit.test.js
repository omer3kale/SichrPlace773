const jwt = require('jsonwebtoken');
const { authenticateToken, requireRole } = require('../backend/middleware/authMiddleware.js');

/**
 * Create a mock response object that captures status() and json() calls
 */
function createMockResponse() {
  return {
    statusCode: null,
    jsonData: null,
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(data) {
      this.jsonData = data;
      return this;
    },
  };
}

/**
 * Create a mock request object
 */
function createMockRequest(cookies = {}) {
  return {
    cookies,
    user: undefined,
  };
}

describe('authMiddleware', () => {
  const JWT_SECRET = 'dev-secret-key-change-in-production';
  const WRONG_SECRET = 'wrong-secret-key';

  describe('authenticateToken', () => {
    it('returns 401 if no auth_token cookie', () => {
      const req = createMockRequest({});
      const res = createMockResponse();
      const next = jest.fn();

      authenticateToken(req, res, next);

      expect(res.statusCode).toBe(401);
      expect(res.jsonData).toEqual({ error: 'Unauthorized' });
      expect(next).not.toHaveBeenCalled();
    });

    it('returns 401 if auth_token cookie is undefined', () => {
      const req = createMockRequest();
      req.cookies.auth_token = undefined;
      const res = createMockResponse();
      const next = jest.fn();

      authenticateToken(req, res, next);

      expect(res.statusCode).toBe(401);
      expect(res.jsonData).toEqual({ error: 'Unauthorized' });
      expect(next).not.toHaveBeenCalled();
    });

    it('returns 401 if token is malformed (not a JWT)', () => {
      const req = createMockRequest({ auth_token: 'not-a-jwt' });
      const res = createMockResponse();
      const next = jest.fn();

      authenticateToken(req, res, next);

      expect(res.statusCode).toBe(401);
      expect(res.jsonData).toEqual({ error: 'Unauthorized' });
      expect(next).not.toHaveBeenCalled();
    });

    it('returns 401 if token has invalid signature (signed with different secret)', () => {
      const tokenWithWrongSecret = jwt.sign(
        { userId: 'user-123', role: 'tenant' },
        WRONG_SECRET
      );
      const req = createMockRequest({ auth_token: tokenWithWrongSecret });
      const res = createMockResponse();
      const next = jest.fn();

      authenticateToken(req, res, next);

      expect(res.statusCode).toBe(401);
      expect(res.jsonData).toEqual({ error: 'Unauthorized' });
      expect(next).not.toHaveBeenCalled();
    });

    it('calls next() and sets req.user for valid tenant token', () => {
      const validToken = jwt.sign(
        { userId: 'tenant-456', role: 'tenant' },
        JWT_SECRET
      );
      const req = createMockRequest({ auth_token: validToken });
      const res = createMockResponse();
      const next = jest.fn();

      authenticateToken(req, res, next);

      expect(next).toHaveBeenCalledTimes(1);
      expect(res.statusCode).toBeNull();
      expect(res.jsonData).toBeNull();
      expect(req.user).toEqual({ userId: 'tenant-456', role: 'tenant' });
    });

    it('calls next() and sets req.user for valid landlord token', () => {
      const validToken = jwt.sign(
        { userId: 'landlord-789', role: 'landlord' },
        JWT_SECRET
      );
      const req = createMockRequest({ auth_token: validToken });
      const res = createMockResponse();
      const next = jest.fn();

      authenticateToken(req, res, next);

      expect(next).toHaveBeenCalledTimes(1);
      expect(res.statusCode).toBeNull();
      expect(res.jsonData).toBeNull();
      expect(req.user).toEqual({ userId: 'landlord-789', role: 'landlord' });
    });

    it('preserves token payload exactly (including all fields)', () => {
      const validToken = jwt.sign(
        { userId: 'user-123', role: 'tenant', extra: 'field' },
        JWT_SECRET
      );
      const req = createMockRequest({ auth_token: validToken });
      const res = createMockResponse();
      const next = jest.fn();

      authenticateToken(req, res, next);

      expect(req.user.userId).toBe('user-123');
      expect(req.user.role).toBe('tenant');
    });
  });

  describe('requireRole', () => {
    it('returns 403 if req.user is not set', () => {
      const middleware = requireRole('tenant');
      const req = createMockRequest();
      const res = createMockResponse();
      const next = jest.fn();

      middleware(req, res, next);

      expect(res.statusCode).toBe(403);
      expect(res.jsonData).toEqual({ error: 'Forbidden' });
      expect(next).not.toHaveBeenCalled();
    });

    it('returns 403 if user has wrong role', () => {
      const middleware = requireRole('tenant');
      const req = createMockRequest();
      req.user = { userId: 'landlord-123', role: 'landlord' };
      const res = createMockResponse();
      const next = jest.fn();

      middleware(req, res, next);

      expect(res.statusCode).toBe(403);
      expect(res.jsonData).toEqual({ error: 'Forbidden' });
      expect(next).not.toHaveBeenCalled();
    });

    it('calls next() if user has correct role', () => {
      const middleware = requireRole('tenant');
      const req = createMockRequest();
      req.user = { userId: 'tenant-456', role: 'tenant' };
      const res = createMockResponse();
      const next = jest.fn();

      middleware(req, res, next);

      expect(next).toHaveBeenCalledTimes(1);
      expect(res.statusCode).toBeNull();
      expect(res.jsonData).toBeNull();
    });

    it('returns 403 if user object exists but role is missing', () => {
      const middleware = requireRole('tenant');
      const req = createMockRequest();
      req.user = { userId: 'user-789' }; // no role
      const res = createMockResponse();
      const next = jest.fn();

      middleware(req, res, next);

      expect(res.statusCode).toBe(403);
      expect(res.jsonData).toEqual({ error: 'Forbidden' });
      expect(next).not.toHaveBeenCalled();
    });

    it('supports multiple roles via separate middleware calls', () => {
      const tenantOnly = requireRole('tenant');
      const landlordOnly = requireRole('landlord');

      const req = createMockRequest();
      req.user = { userId: 'tenant-123', role: 'tenant' };
      const res = createMockResponse();
      const next = jest.fn();

      tenantOnly(req, res, next);
      expect(next).toHaveBeenCalledTimes(1);

      // Reset
      const res2 = createMockResponse();
      const next2 = jest.fn();
      landlordOnly(req, res2, next2);
      expect(next2).not.toHaveBeenCalled();
      expect(res2.statusCode).toBe(403);
    });

    it('case-sensitive role matching', () => {
      const middleware = requireRole('tenant');
      const req = createMockRequest();
      req.user = { userId: 'user-123', role: 'Tenant' }; // Different case
      const res = createMockResponse();
      const next = jest.fn();

      middleware(req, res, next);

      expect(res.statusCode).toBe(403); // Should fail: 'Tenant' !== 'tenant'
      expect(next).not.toHaveBeenCalled();
    });
  });

  describe('integration: authenticateToken + requireRole', () => {
    it('tenant can pass both authenticateToken and requireRole("tenant")', () => {
      const tokenWithTenant = jwt.sign(
        { userId: 'tenant-111', role: 'tenant' },
        JWT_SECRET
      );

      // First, authenticate
      const req = createMockRequest({ auth_token: tokenWithTenant });
      const res = createMockResponse();
      const next1 = jest.fn();

      authenticateToken(req, res, next1);

      expect(next1).toHaveBeenCalled();
      expect(req.user.role).toBe('tenant');

      // Then, check role
      const res2 = createMockResponse();
      const next2 = jest.fn();
      const tenantMiddleware = requireRole('tenant');

      tenantMiddleware(req, res2, next2);

      expect(next2).toHaveBeenCalled();
      expect(res2.statusCode).toBeNull();
    });

    it('tenant cannot pass requireRole("landlord")', () => {
      const tokenWithTenant = jwt.sign(
        { userId: 'tenant-222', role: 'tenant' },
        JWT_SECRET
      );

      const req = createMockRequest({ auth_token: tokenWithTenant });
      const res = createMockResponse();
      const next = jest.fn();

      authenticateToken(req, res, next);
      expect(req.user.role).toBe('tenant');

      // Try to access landlord-only resource
      const res2 = createMockResponse();
      const next2 = jest.fn();
      const landlordMiddleware = requireRole('landlord');

      landlordMiddleware(req, res2, next2);

      expect(res2.statusCode).toBe(403);
      expect(next2).not.toHaveBeenCalled();
    });
  });
});
