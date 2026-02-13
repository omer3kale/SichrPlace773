/** tests/auth.test.js
 * Tests for authentication endpoints
 * Covers: registration, login, email verification, auth middleware
 */
const { describe, it, expect, beforeEach } = require('@jest/globals');
const request = require('supertest');
const app = require('../backend/index.js');
const { seedUser, cleanupDatabase } = require('./setup.js');

describe('Authentication', () => {
  beforeEach(async () => {
    await cleanupDatabase();
  });

  describe('POST /api/auth/register', () => {
    it('should register a new user with valid data', async () => {
      const res = await request(app)
        .post('/api/auth/register')
        .send({
          email: 'newuser@test.com',
          username: 'newusertest',
          password: 'SecurePass123',
          role: 'tenant',
        });

      expect(res.status).toBe(201);
      expect(res.body).toHaveProperty('message');
      expect(res.body).toHaveProperty('userId');
      expect(res.body).toHaveProperty('verificationToken');
    });

    it('should reject registration with missing fields', async () => {
      const res = await request(app)
        .post('/api/auth/register')
        .send({
          email: 'test@test.com',
        });

      expect(res.status).toBe(400);
      expect(res.body).toHaveProperty('error');
      expect(res.body.error).toBe('Missing required fields');
    });

    it('should reject registration with invalid email', async () => {
      const res = await request(app)
        .post('/api/auth/register')
        .send({
          email: 'not-an-email',
          username: 'testuser',
          password: 'SecurePass123',
        });

      expect(res.status).toBe(400);
      expect(res.body.error).toBe('Invalid email format');
    });

    it('should reject registration with weak password', async () => {
      const res = await request(app)
        .post('/api/auth/register')
        .send({
          email: 'test@test.com',
          username: 'testuser',
          password: 'weak',
        });

      expect(res.status).toBe(400);
      expect(res.body.error).toBe('Password too weak');
    });

    it('should reject registration with invalid username', async () => {
      const res = await request(app)
        .post('/api/auth/register')
        .send({
          email: 'test@test.com',
          username: 'ab',
          password: 'SecurePass123',
        });

      expect(res.status).toBe(400);
      expect(res.body.error).toBe('Invalid username');
    });

    it('should return 409 for duplicate email', async () => {
      await seedUser('tenant1', true);

      const res = await request(app)
        .post('/api/auth/register')
        .send({
          email: 'tenant1@test.com',
          username: 'differentusername',
          password: 'SecurePass123',
        });

      expect(res.status).toBe(409);
      expect(res.body.error).toBe('Email already registered');
    });

    it('should return 409 for duplicate username', async () => {
      const firstRes = await request(app)
        .post('/api/auth/register')
        .send({
          email: 'first@test.com',
          username: 'duplicateusername',
          password: 'SecurePass123',
        });

      expect(firstRes.status).toBe(201);

      const secondRes = await request(app)
        .post('/api/auth/register')
        .send({
          email: 'second@test.com',
          username: 'duplicateusername',
          password: 'SecurePass123',
        });

      expect(secondRes.status).toBe(409);
      expect(secondRes.body.error).toBe('Username already taken');
    });

    it('should return verificationToken in response body', async () => {
      const res = await request(app)
        .post('/api/auth/register')
        .send({
          email: 'verifytest@test.com',
          username: 'verifytestuser',
          password: 'SecurePass123',
        });

      expect(res.status).toBe(201);
      expect(res.body).toHaveProperty('verificationToken');
      expect(typeof res.body.verificationToken).toBe('string');
    });
  });

  describe('POST /api/auth/login', () => {
    it('should fail login for unverified email', async () => {
      await seedUser('tenant1', false);

      const res = await request(app)
        .post('/api/auth/login')
        .send({
          email: 'tenant1@test.com',
          password: 'TestPassword123',
        });

      expect(res.status).toBe(403);
      expect(res.body.error).toBe('Email not verified');
    });

    it('should succeed login after email is verified', async () => {
      await seedUser('tenant1', true);

      const res = await request(app)
        .post('/api/auth/login')
        .send({
          email: 'tenant1@test.com',
          password: 'TestPassword123',
        });

      expect(res.status).toBe(200);
      expect(res.body).toHaveProperty('message');
      expect(res.body).toHaveProperty('user');
      expect(res.body.user.email).toBe('tenant1@test.com');
    });

    it('should set auth_token cookie on successful login', async () => {
      await seedUser('tenant1', true);

      const res = await request(app)
        .post('/api/auth/login')
        .send({
          email: 'tenant1@test.com',
          password: 'TestPassword123',
        });

      expect(res.status).toBe(200);
      expect(res.headers['set-cookie']).toBeDefined();
      expect(res.headers['set-cookie'][0]).toContain('auth_token=');
    });

    it('should fail with wrong password', async () => {
      await seedUser('tenant1', true);

      const res = await request(app)
        .post('/api/auth/login')
        .send({
          email: 'tenant1@test.com',
          password: 'WrongPassword123',
        });

      expect(res.status).toBe(401);
      expect(res.body.error).toBe('Invalid credentials');
    });

    it('should fail when user does not exist', async () => {
      const res = await request(app)
        .post('/api/auth/login')
        .send({
          email: 'nonexistent@test.com',
          password: 'AnyPassword123',
        });

      expect(res.status).toBe(401);
      expect(res.body.error).toBe('Invalid credentials');
    });

    it('should reject login with missing email', async () => {
      const res = await request(app)
        .post('/api/auth/login')
        .send({
          password: 'AnyPassword123',
        });

      expect(res.status).toBe(400);
      expect(res.body.error).toBe('Missing required fields');
    });

    it('should reject login with missing password', async () => {
      const res = await request(app)
        .post('/api/auth/login')
        .send({
          email: 'test@test.com',
        });

      expect(res.status).toBe(400);
      expect(res.body.error).toBe('Missing required fields');
    });
  });

  describe('Authentication middleware', () => {
    it('should block access to protected routes without cookie', async () => {
      const res = await request(app)
        .get('/api/applicant/profile');

      expect(res.status).toBe(401);
    });

    it('should allow access to protected routes with valid cookie', async () => {
      await seedUser('tenant1', true);

      const loginRes = await request(app)
        .post('/api/auth/login')
        .send({
          email: 'tenant1@test.com',
          password: 'TestPassword123',
        });

      const cookies = loginRes.headers['set-cookie'][0].split(';')[0];

      const profileRes = await request(app)
        .get('/api/applicant/profile')
        .set('Cookie', cookies);

      expect(profileRes.status).toBe(200);
    });

    it('should reject requests with invalid token', async () => {
      const res = await request(app)
        .get('/api/applicant/profile')
        .set('Cookie', 'auth_token=invalid.token.here');

      expect(res.status).toBe(401);
    });

    it('should reject requests with malformed cookie', async () => {
      const res = await request(app)
        .get('/api/applicant/profile')
        .set('Cookie', 'auth_token=');

      expect(res.status).toBe(401);
    });
  });

  describe('POST /api/auth/logout', () => {
    it('should clear auth_token cookie on logout', async () => {
      await seedUser('tenant1', true);

      const loginRes = await request(app)
        .post('/api/auth/login')
        .send({
          email: 'tenant1@test.com',
          password: 'TestPassword123',
        });

      const cookies = loginRes.headers['set-cookie'][0].split(';')[0];

      const logoutRes = await request(app)
        .post('/api/auth/logout')
        .set('Cookie', cookies);

      expect(logoutRes.status).toBe(200);
      expect(logoutRes.body).toHaveProperty('message');
      expect(logoutRes.headers['set-cookie']).toBeDefined();
    });

    it('should return 200 even without authentication', async () => {
      const res = await request(app)
        .post('/api/auth/logout');

      expect(res.status).toBe(200);
    });
  });
});
