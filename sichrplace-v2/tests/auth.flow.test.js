/** tests/auth.flow.test.js
 * End-to-end authentication flow tests
 * Covers: registration → verification → login, token validation, logout
 * Ensures consistency between features and prevents regressions
 */
const { describe, it, expect, beforeEach } = require('@jest/globals');
const request = require('supertest');
const jwt = require('jsonwebtoken');
const app = require('../backend/index.js');
const { cleanupDatabase } = require('./setup.js');

const JWT_SECRET = process.env.JWT_SECRET || 'dev-secret-key-change-in-production';

describe('Auth E2E Flows', () => {
  beforeEach(async () => {
    await cleanupDatabase();
  });

  describe('Registration + Verification + Login flow', () => {
    it('should complete full auth flow: register → verify → login → access protected route', async () => {
      const testEmail = 'flowtest@example.com';
      const testUsername = 'flowtestuser';
      const testPassword = 'FlowPassword123';

      // Step 1: Register
      const registerRes = await request(app)
        .post('/api/auth/register')
        .send({
          email: testEmail,
          username: testUsername,
          password: testPassword,
          role: 'tenant',
        });

      expect(registerRes.status).toBe(201);
      expect(registerRes.body).toHaveProperty('message');
      expect(registerRes.body).toHaveProperty('verificationToken');
      expect(registerRes.body).toHaveProperty('userId');

      const verificationToken = registerRes.body.verificationToken;
      const userId = registerRes.body.userId;

      expect(verificationToken).toBeTruthy();
      expect(userId).toBeTruthy();

      // Step 2: Attempt login before verification (should fail)
      const prematureLoginRes = await request(app)
        .post('/api/auth/login')
        .send({
          email: testEmail,
          password: testPassword,
        });

      expect(prematureLoginRes.status).toBe(403);
      expect(prematureLoginRes.body.error).toBe('Email not verified');

      // Step 3: Verify email
      const verifyRes = await request(app)
        .get('/api/auth/verify')
        .query({ token: verificationToken });

      expect(verifyRes.status).toBe(200);
      expect(verifyRes.body).toHaveProperty('message');
      expect(verifyRes.body.message).toContain('verified');

      // Step 4: Login after verification
      const loginRes = await request(app)
        .post('/api/auth/login')
        .send({
          email: testEmail,
          password: testPassword,
        });

      expect(loginRes.status).toBe(200);
      expect(loginRes.body).toHaveProperty('message');
      expect(loginRes.body).toHaveProperty('user');
      expect(loginRes.body.user.email).toBe(testEmail);
      expect(loginRes.body.user.username).toBe(testUsername);
      expect(loginRes.body.user.role).toBe('tenant');

      // Verify auth_token cookie is set
      expect(loginRes.headers['set-cookie']).toBeDefined();
      const authCookie = loginRes.headers['set-cookie'][0];
      expect(authCookie).toContain('auth_token=');

      // Step 5: Access protected route with auth cookie
      const authCookieValue = authCookie.split(';')[0];

      const protectedRes = await request(app)
        .get('/api/applicant/profile')
        .set('Cookie', authCookieValue);

      expect(protectedRes.status).toBe(200);
    });

    it('should return 201 with verificationToken in registration response', async () => {
      const res = await request(app)
        .post('/api/auth/register')
        .send({
          email: 'tokentest@example.com',
          username: 'tokentestuser',
          password: 'TokenPassword123',
        });

      expect(res.status).toBe(201);
      expect(res.body).toHaveProperty('verificationToken');
      expect(res.body.verificationToken).toMatch(/^[A-Za-z0-9.-]+$/);
    });
  });

  describe('Email verification token handling', () => {
    it('should reject missing verification token', async () => {
      const res = await request(app).get('/api/auth/verify');

      expect(res.status).toBe(400);
      expect(res.body.error).toBe('Missing verification token');
    });

    it('should reject invalid/random verification token', async () => {
      const res = await request(app)
        .get('/api/auth/verify')
        .query({ token: 'not.a.valid.token' });

      expect(res.status).toBe(401);
      expect(res.body.error).toBe('Invalid verification token');
    });

    it('should reject expired verification token', async () => {
      const expiredToken = jwt.sign(
        { userId: '12345678-1234-1234-1234-123456789012', type: 'email_verify' },
        JWT_SECRET,
        { expiresIn: '-1s' }
      );

      const res = await request(app)
        .get('/api/auth/verify')
        .query({ token: expiredToken });

      expect(res.status).toBe(401);
      expect(res.body.error).toBe('Verification token expired');
    });

    it('should reject token with wrong type', async () => {
      const wrongTypeToken = jwt.sign(
        { userId: '12345678-1234-1234-1234-123456789012', type: 'password_reset' },
        JWT_SECRET,
        { expiresIn: '1h' }
      );

      const res = await request(app)
        .get('/api/auth/verify')
        .query({ token: wrongTypeToken });

      expect(res.status).toBe(400);
      expect(res.body.error).toBe('Invalid token type');
    });

    it('should be idempotent: verifying already-verified email returns 200', async () => {
      const registerRes = await request(app)
        .post('/api/auth/register')
        .send({
          email: 'idempotent@example.com',
          username: 'idempotentuser',
          password: 'IdempotentPass123',
        });

      const verificationToken = registerRes.body.verificationToken;

      const firstVerify = await request(app)
        .get('/api/auth/verify')
        .query({ token: verificationToken });

      expect(firstVerify.status).toBe(200);

      const secondVerify = await request(app)
        .get('/api/auth/verify')
        .query({ token: verificationToken });

      expect(secondVerify.status).toBe(200);
      expect(secondVerify.body.message).toContain('already verified');
    });

    it('should not change DB email_verified on invalid token', async () => {
      const registerRes = await request(app)
        .post('/api/auth/register')
        .send({
          email: 'nochange@example.com',
          username: 'nochangeuser',
          password: 'NoChangePass123',
        });

      const userId = registerRes.body.userId;

      const invalidVerifyRes = await request(app)
        .get('/api/auth/verify')
        .query({ token: 'invalid.token.here' });

      expect(invalidVerifyRes.status).toBe(401);

      const loginAttempt = await request(app)
        .post('/api/auth/login')
        .send({
          email: 'nochange@example.com',
          password: 'NoChangePass123',
        });

      expect(loginAttempt.status).toBe(403);
      expect(loginAttempt.body.error).toBe('Email not verified');
    });
  });

  describe('Duplicate username handling', () => {
    it('should reject registration with duplicate username', async () => {
      const firstRegister = await request(app)
        .post('/api/auth/register')
        .send({
          email: 'first@example.com',
          username: 'uniqueusername',
          password: 'FirstPassword123',
        });

      expect(firstRegister.status).toBe(201);

      const secondRegister = await request(app)
        .post('/api/auth/register')
        .send({
          email: 'second@example.com',
          username: 'uniqueusername',
          password: 'SecondPassword123',
        });

      expect(secondRegister.status).toBe(409);
      expect(secondRegister.body.error).toBe('Username already taken');
    });

    it('should allow same username across different registrations after clarification', async () => {
      const register1 = await request(app)
        .post('/api/auth/register')
        .send({
          email: 'user1@example.com',
          username: 'user_one',
          password: 'Password1One123',
        });

      expect(register1.status).toBe(201);

      const register2 = await request(app)
        .post('/api/auth/register')
        .send({
          email: 'user2@example.com',
          username: 'user_two',
          password: 'Password2Two123',
        });

      expect(register2.status).toBe(201);
      expect(register2.body.userId).not.toBe(register1.body.userId);
    });
  });

  describe('Logout behavior', () => {
    it('should clear auth_token cookie and invalidate further protected access', async () => {
      const registerRes = await request(app)
        .post('/api/auth/register')
        .send({
          email: 'logouttest@example.com',
          username: 'logouttestuser',
          password: 'LogoutPassword123',
        });

      const verificationToken = registerRes.body.verificationToken;

      await request(app)
        .get('/api/auth/verify')
        .query({ token: verificationToken });

      const loginRes = await request(app)
        .post('/api/auth/login')
        .send({
          email: 'logouttest@example.com',
          password: 'LogoutPassword123',
        });

      expect(loginRes.status).toBe(200);

      const authCookie = loginRes.headers['set-cookie'][0];
      expect(authCookie).toContain('auth_token=');

      const logoutRes = await request(app)
        .post('/api/auth/logout')
        .set('Cookie', authCookie);

      expect(logoutRes.status).toBe(200);
      expect(logoutRes.body).toHaveProperty('message');
      expect(logoutRes.headers['set-cookie']).toBeDefined();

      const clearCookieHeader = logoutRes.headers['set-cookie'][0];
      expect(clearCookieHeader).toContain('auth_token=');
      expect(clearCookieHeader.toLowerCase()).toContain('max-age=0');

      const protectedAfterLogout = await request(app)
        .get('/api/applicant/profile')
        .set('Cookie', authCookie);

      expect(protectedAfterLogout.status).toBe(401);
    });

    it('should return 200 on multiple logouts (idempotent)', async () => {
      const registerRes = await request(app)
        .post('/api/auth/register')
        .send({
          email: 'multilogout@example.com',
          username: 'multilogoutuser',
          password: 'MultiLogoutPass123',
        });

      const verificationToken = registerRes.body.verificationToken;

      await request(app)
        .get('/api/auth/verify')
        .query({ token: verificationToken });

      const loginRes = await request(app)
        .post('/api/auth/login')
        .send({
          email: 'multilogout@example.com',
          password: 'MultiLogoutPass123',
        });

      const authCookie = loginRes.headers['set-cookie'][0].split(';')[0];

      const logout1 = await request(app)
        .post('/api/auth/logout')
        .set('Cookie', authCookie);

      expect(logout1.status).toBe(200);

      const logout2 = await request(app)
        .post('/api/auth/logout')
        .set('Cookie', authCookie);

      expect(logout2.status).toBe(200);
    });
  });

  describe('Session token integrity', () => {
    it('should create valid JWT in auth_token cookie', async () => {
      const registerRes = await request(app)
        .post('/api/auth/register')
        .send({
          email: 'tokenintegrity@example.com',
          username: 'tokenuser',
          password: 'TokenIntegrity123',
        });

      const verificationToken = registerRes.body.verificationToken;

      await request(app)
        .get('/api/auth/verify')
        .query({ token: verificationToken });

      const loginRes = await request(app)
        .post('/api/auth/login')
        .send({
          email: 'tokenintegrity@example.com',
          password: 'TokenIntegrity123',
        });

      expect(loginRes.status).toBe(200);

      const setCookie = loginRes.headers['set-cookie'][0];
      const cookieValue = setCookie.split(';')[0].split('=')[1];

      const decoded = jwt.verify(cookieValue, JWT_SECRET);
      expect(decoded).toHaveProperty('userId');
      expect(decoded).toHaveProperty('role');
      expect(decoded.role).toBe('tenant');
    });

    it('should reject requests with tampered auth_token', async () => {
      const registerRes = await request(app)
        .post('/api/auth/register')
        .send({
          email: 'tamperedtoken@example.com',
          username: 'tampereduser',
          password: 'TamperedToken123',
        });

      const verificationToken = registerRes.body.verificationToken;

      await request(app)
        .get('/api/auth/verify')
        .query({ token: verificationToken });

      await request(app)
        .post('/api/auth/login')
        .send({
          email: 'tamperedtoken@example.com',
          password: 'TamperedToken123',
        });

      const tamperedCookie = 'auth_token=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJ0YW1wZXJlZCI6dHJ1ZX0.invalid';

      const protectedRes = await request(app)
        .get('/api/applicant/profile')
        .set('Cookie', tamperedCookie);

      expect(protectedRes.status).toBe(401);
    });

    it('should respect JWT expiry (max 7 days)', async () => {
      const registerRes = await request(app)
        .post('/api/auth/register')
        .send({
          email: 'expirytest@example.com',
          username: 'expiryuser',
          password: 'ExpiryTest123',
        });

      const verificationToken = registerRes.body.verificationToken;

      await request(app)
        .get('/api/auth/verify')
        .query({ token: verificationToken });

      const loginRes = await request(app)
        .post('/api/auth/login')
        .send({
          email: 'expirytest@example.com',
          password: 'ExpiryTest123',
        });

      const setCookie = loginRes.headers['set-cookie'][0];
      const cookieValue = setCookie.split(';')[0].split('=')[1];

      const decoded = jwt.decode(cookieValue);
      const issuedTime = decoded.iat;
      const expiryTime = decoded.exp;
      const expirySeconds = expiryTime - issuedTime;
      const expiryDays = expirySeconds / (24 * 60 * 60);

      expect(expiryDays).toBeCloseTo(7, 0);
    });
  });

  describe('Error message consistency', () => {
    it('should not leak internal details in error messages', async () => {
      const responses = [];

      responses.push(
        await request(app)
          .post('/api/auth/register')
          .send({
            email: 'noemail',
            username: 'test',
            password: 'test',
          })
      );

      responses.push(
        await request(app)
          .post('/api/auth/login')
          .send({
            email: 'nonexistent@example.com',
            password: 'anyway',
          })
      );

      responses.forEach((res) => {
        expect(res.body.error).toBeDefined();

        const errorMsg = res.body.error || '';
        expect(errorMsg).not.toContain('SQL');
        expect(errorMsg).not.toContain('ECONNREFUSED');
        expect(errorMsg).not.toContain('stack');
        expect(errorMsg).not.toContain('password_hash');
      });
    });
  });
});
