/** tests/applicantProfile.test.js
 * Tests for applicant profile endpoints
 * Covers: GET, PUT, validation, public view
 * 
 * Field mapping: SQL snake_case → DTO camelCase
 * - first_name → firstName, last_name → lastName
 * - max_rent_eur → maxRentEUR, min_rooms → minRooms
 * - employment_status → employmentStatus
 * - has_pets → hasPets, smokes, allows_sharing → allowsSharing, is_student → isStudent
 * - preferred_move_in → preferredMoveIn, earliest_move_in → earliestMoveIn
 */
const { describe, it, expect, beforeEach } = require('@jest/globals');
const request = require('supertest');
const app = require('../backend/index.js');
const { seedUser, seedApartmentProfile, cleanupDatabase } = require('./setup.js');

describe('Applicant Profile', () => {
  let user;
  let authCookie;

  beforeEach(async () => {
    await cleanupDatabase();
    user = await seedUser('tenant1', true);

    const loginRes = await request(app)
      .post('/api/auth/login')
      .send({
        email: 'tenant1@test.com',
        password: 'TestPassword123',
      });

    authCookie = loginRes.headers['set-cookie'][0].split(';')[0];
  });

  describe('GET /api/applicant/profile', () => {
    it('should return empty profile for new user', async () => {
      const res = await request(app)
        .get('/api/applicant/profile')
        .set('Cookie', authCookie);

      expect(res.status).toBe(200);
      // DTO should have camelCase fields but may be empty
      expect(res.body).toBeDefined();
      // Should not expose internal fields
      expect(res.body).not.toHaveProperty('id');
      expect(res.body).not.toHaveProperty('user_id');
      expect(res.body).not.toHaveProperty('created_at');
      expect(res.body).not.toHaveProperty('updated_at');
    });

    it('should return existing profile with all DTO fields in camelCase', async () => {
      await seedApartmentProfile(user.id, {
        first_name: 'John',
        last_name: 'Doe',
        email: 'john@example.com',
        phone: '+1234567890',
        city: 'Berlin',
        occupation: 'Developer',
        employment_status: 'working',
        net_income_eur: 3000,
        max_rent_eur: 1200,
        min_rooms: 1.5,
        preferred_move_in: '2026-04-01',
        earliest_move_in: '2026-03-15',
        has_pets: 1,
        smokes: 0,
        allows_sharing: 1,
        is_student: 0,
        notes: 'Looking for apartment near city center',
      });

      const res = await request(app)
        .get('/api/applicant/profile')
        .set('Cookie', authCookie);

      expect(res.status).toBe(200);
      // Verify camelCase fields are present
      expect(res.body).toHaveProperty('firstName', 'John');
      expect(res.body).toHaveProperty('lastName', 'Doe');
      expect(res.body).toHaveProperty('email', 'john@example.com');
      expect(res.body).toHaveProperty('phone', '+1234567890');
      expect(res.body).toHaveProperty('city', 'Berlin');
      expect(res.body).toHaveProperty('occupation', 'Developer');
      expect(res.body).toHaveProperty('employmentStatus', 'working');
      expect(res.body).toHaveProperty('netIncomeEUR', 3000);
      expect(res.body).toHaveProperty('maxRentEUR', 1200);
      expect(res.body).toHaveProperty('minRooms', 1.5);
      expect(res.body).toHaveProperty('preferredMoveIn', '2026-04-01');
      expect(res.body).toHaveProperty('earliestMoveIn', '2026-03-15');
      // BIT fields should be boolean
      expect(res.body.hasPets).toBe(true);  // 1 -> true
      expect(res.body.smokes).toBe(false);  // 0 -> false
      expect(res.body.allowsSharing).toBe(true);  // 1 -> true
      expect(res.body.isStudent).toBe(false);  // 0 -> false
      expect(res.body.notes).toBe('Looking for apartment near city center');
    });

    it('should require authentication', async () => {
      const res = await request(app)
        .get('/api/applicant/profile');

      expect(res.status).toBe(401);
    });
  });

  describe('PUT /api/applicant/profile', () => {
    it('should save a valid profile with new schema fields', async () => {
      const profileData = {
        firstName: 'Jane',
        lastName: 'Smith',
        email: 'jane@example.com',
        phone: '+1987654321',
        city: 'Munich',
        occupation: 'Designer',
        employmentStatus: 'working',
        netIncomeEUR: 2500,
        maxRentEUR: 900,
        minRooms: 1,
        preferredMoveIn: '2026-05-01',
        earliestMoveIn: '2026-04-15',
        hasPets: true,
        smokes: false,
        allowsSharing: true,
        isStudent: false,
        notes: 'Quiet person, respectful of shared spaces',
      };

      const res = await request(app)
        .put('/api/applicant/profile')
        .set('Cookie', authCookie)
        .send(profileData);

      expect(res.status).toBe(200);
      // Response should echo back the saved profile in camelCase
      expect(res.body).toHaveProperty('firstName', 'Jane');
      expect(res.body).toHaveProperty('maxRentEUR', 900);
    });

    it('should validate employment_status enum (student, working, self_employed, unemployed, retired)', async () => {
      const res = await request(app)
        .put('/api/applicant/profile')
        .set('Cookie', authCookie)
        .send({
          employmentStatus: 'invalid-status',
        });

      expect(res.status).toBe(400);
      expect(res.body.error).toBeDefined();
    });

    it('should accept valid employment_status values', async () => {
      const validStatuses = ['student', 'working', 'self_employed', 'unemployed', 'retired'];

      for (const status of validStatuses) {
        const res = await request(app)
          .put('/api/applicant/profile')
          .set('Cookie', authCookie)
          .send({
            employmentStatus: status,
          });

        expect(res.status).toBe(200);
      }
    });

    it('should validate phone field length (max 50 chars)', async () => {
      const res = await request(app)
        .put('/api/applicant/profile')
        .set('Cookie', authCookie)
        .send({
          phone: 'x'.repeat(51),
        });

      expect(res.status).toBe(400);
      expect(res.body.error).toBeDefined();
    });

    it('should validate city field length (max 100 chars)', async () => {
      const res = await request(app)
        .put('/api/applicant/profile')
        .set('Cookie', authCookie)
        .send({
          city: 'x'.repeat(101),
        });

      expect(res.status).toBe(400);
      expect(res.body.error).toBeDefined();
    });

    it('should validate maxRentEUR numeric range (0-100000)', async () => {
      const res = await request(app)
        .put('/api/applicant/profile')
        .set('Cookie', authCookie)
        .send({
          maxRentEUR: 100001,
        });

      expect(res.status).toBe(400);
      expect(res.body.error).toBeDefined();
    });

    it('should reject negative maxRentEUR', async () => {
      const res = await request(app)
        .put('/api/applicant/profile')
        .set('Cookie', authCookie)
        .send({
          maxRentEUR: -100,
        });

      expect(res.status).toBe(400);
      expect(res.body.error).toBeDefined();
    });

    it('should validate minRooms numeric range', async () => {
      const res = await request(app)
        .put('/api/applicant/profile')
        .set('Cookie', authCookie)
        .send({
          minRooms: 101,
        });

      expect(res.status).toBe(400);
      expect(res.body.error).toBeDefined();
    });

    it('should validate notes length constraint (max 1000 chars)', async () => {
      const res = await request(app)
        .put('/api/applicant/profile')
        .set('Cookie', authCookie)
        .send({
          notes: 'a'.repeat(1001),
        });

      expect(res.status).toBe(400);
      expect(res.body.error).toBeDefined();
    });

    it('should accept valid notes at max length (1000 chars)', async () => {
      const res = await request(app)
        .put('/api/applicant/profile')
        .set('Cookie', authCookie)
        .send({
          notes: 'a'.repeat(1000),
        });

      expect(res.status).toBe(200);
    });

    it('should allow null/optional fields', async () => {
      const res = await request(app)
        .put('/api/applicant/profile')
        .set('Cookie', authCookie)
        .send({
          phone: null,
          city: null,
          maxRentEUR: null,
          notes: null,
        });

      expect(res.status).toBe(200);
    });

    it('should update existing profile', async () => {
      await seedApartmentProfile(user.id, {
        first_name: 'John',
        last_name: 'Doe',
        max_rent_eur: 1000,
      });

      const updateRes = await request(app)
        .put('/api/applicant/profile')
        .set('Cookie', authCookie)
        .send({
          firstName: 'Jane',
          lastName: 'Smith',
          maxRentEUR: 1200,
        });

      expect(updateRes.status).toBe(200);

      const getRes = await request(app)
        .get('/api/applicant/profile')
        .set('Cookie', authCookie);

      expect(getRes.body.firstName).toBe('Jane');
      expect(getRes.body.lastName).toBe('Smith');
      expect(getRes.body.maxRentEUR).toBe(1200);
    });

    it('should require authentication', async () => {
      const res = await request(app)
        .put('/api/applicant/profile')
        .send({
          firstName: 'Jane',
          maxRentEUR: 1000,
        });

      expect(res.status).toBe(401);
    });
  });
  describe('GET /api/applicant/profile/public/:userId', () => {
    it('should return safe fields for public profile', async () => {
      await seedApartmentProfile(user.id, {
        first_name: 'John',
        last_name: 'Doe',
        occupation: 'Developer',
        city: 'Berlin',
        notes: 'Looking for a quiet apartment with good transit access.',
      });

      const res = await request(app)
        .get(`/api/applicant/profile/public/${user.id}`);

      expect(res.status).toBe(200);
      // Public profile should have limited fields in camelCase
      expect(res.body).toHaveProperty('firstName', 'John');
      expect(res.body).toHaveProperty('lastName', 'Doe');
      expect(res.body).toHaveProperty('occupation', 'Developer');
      expect(res.body).toHaveProperty('city', 'Berlin');
      expect(res.body).toHaveProperty('notes');
      
      // Should not expose sensitive fields
      expect(res.body).not.toHaveProperty('email');
      expect(res.body).not.toHaveProperty('phone');
      expect(res.body).not.toHaveProperty('netIncomeEUR');
      expect(res.body).not.toHaveProperty('maxRentEUR');
    });

    it('should truncate notes to 200 chars in public view', async () => {
      const longNotes = 'a'.repeat(300);

      await seedApartmentProfile(user.id, {
        notes: longNotes,
      });

      const res = await request(app)
        .get(`/api/applicant/profile/public/${user.id}`);

      expect(res.status).toBe(200);
      expect(res.body.notes.length).toBeLessThanOrEqual(200);
    });

    it('should require valid user ID format', async () => {
      const res = await request(app)
        .get('/api/applicant/profile/public/invalid-id');

      expect(res.status).toBe(404);
    });

    it('should return 404 for nonexistent user', async () => {
      const fakeUserId = '550e8400-e29b-41d4-a716-446655440000';

      const res = await request(app)
        .get(`/api/applicant/profile/public/${fakeUserId}`);

      expect(res.status).toBe(404);
    });
  });
});
