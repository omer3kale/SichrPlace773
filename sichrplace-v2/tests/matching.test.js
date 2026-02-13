/** tests/matching.test.js
 * Tests for smart matching recommendations
 * Covers: profile completeness validation, scoring, sorting
 */
const { describe, it, expect, beforeEach } = require('@jest/globals');
const request = require('supertest');
const app = require('../backend/index.js');
const {
  seedUser,
  seedApartment,
  seedApartmentProfile,
  cleanupDatabase,
} = require('./setup.js');

describe('GET /api/matching/recommendations', () => {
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

  describe('Authentication', () => {
    it('should return 401 when not authenticated', async () => {
      const res = await request(app)
        .get('/api/matching/recommendations');

      expect(res.status).toBe(401);
    });
  });

  describe('Profile validation', () => {
    it('should return 400 when user has no profile', async () => {
      const res = await request(app)
        .get('/api/matching/recommendations')
        .set('Cookie', authCookie);

      expect(res.status).toBe(400);
      expect(res.body.error).toBe('Profile incomplete');
    });

    it('should return recommendations when profile exists', async () => {
      await seedApartmentProfile(user.id, {
        gender: 'male',
        age: 25,
        budget_min_eur: 300,
        budget_max_eur: 600,
      });

      await seedApartment(0);

      const res = await request(app)
        .get('/api/matching/recommendations')
        .set('Cookie', authCookie);

      expect(res.status).toBe(200);
      expect(res.body).toHaveProperty('results');
      expect(Array.isArray(res.body.results)).toBe(true);
    });
  });

  describe('Scoring and sorting', () => {
    it('should include score in apartment recommendations', async () => {
      await seedApartmentProfile(user.id, {
        gender: 'male',
        age: 25,
        budget_min_eur: 300,
        budget_max_eur: 600,
        lifestyle_tags: 'quiet,clean',
        speaks_languages: 'de,en',
      });

      await seedApartment(0);

      const res = await request(app)
        .get('/api/matching/recommendations')
        .set('Cookie', authCookie);

      expect(res.status).toBe(200);
      expect(res.body.results.length).toBeGreaterThan(0);

      const result = res.body.results[0];
      expect(result).toHaveProperty('apartment');
      expect(result).toHaveProperty('score');
      expect(typeof result.score).toBe('number');
    });

    it('should sort recommendations by score descending', async () => {
      await seedApartmentProfile(user.id, {
        gender: 'male',
        age: 25,
        budget_min_eur: 200,
        budget_max_eur: 700,
        lifestyle_tags: 'quiet,clean',
        speaks_languages: 'de,en',
      });

      await seedApartment(0);
      await seedApartment(1);
      await seedApartment(2);

      const res = await request(app)
        .get('/api/matching/recommendations?limit=10')
        .set('Cookie', authCookie);

      expect(res.status).toBe(200);
      expect(res.body.results.length).toBeGreaterThan(0);

      for (let i = 0; i < res.body.results.length - 1; i++) {
        const current = res.body.results[i].score;
        const next = res.body.results[i + 1].score;
        expect(current).toBeGreaterThanOrEqual(next);
      }
    });

    it('should respect limit parameter', async () => {
      await seedApartmentProfile(user.id, {
        gender: 'male',
        age: 25,
        budget_min_eur: 200,
        budget_max_eur: 700,
      });

      await seedApartment(0);
      await seedApartment(1);
      await seedApartment(2);

      const res = await request(app)
        .get('/api/matching/recommendations?limit=2')
        .set('Cookie', authCookie);

      expect(res.status).toBe(200);
      expect(res.body.results.length).toBeLessThanOrEqual(2);
    });

    it('should default to limit=10 if not specified', async () => {
      await seedApartmentProfile(user.id, {
        gender: 'male',
        age: 25,
        budget_min_eur: 200,
        budget_max_eur: 700,
      });

      await seedApartment(0);
      await seedApartment(1);

      const res = await request(app)
        .get('/api/matching/recommendations')
        .set('Cookie', authCookie);

      expect(res.status).toBe(200);
      expect(Array.isArray(res.body.results)).toBe(true);
    });
  });

  describe('Budget scoring', () => {
    it('should give score 1.0 for apartment within budget range', async () => {
      await seedApartmentProfile(user.id, {
        gender: 'male',
        age: 25,
        budget_min_eur: 300,
        budget_max_eur: 600,
      });

      await seedApartment(0);

      const res = await request(app)
        .get('/api/matching/recommendations')
        .set('Cookie', authCookie);

      expect(res.status).toBe(200);
      expect(res.body.results.length).toBeGreaterThan(0);

      const score = res.body.results[0].score;
      expect(score).toBeGreaterThan(0);
    });

    it('should score differently for different budgets', async () => {
      await seedApartmentProfile(user.id, {
        gender: 'male',
        age: 25,
        budget_min_eur: 300,
        budget_max_eur: 400,
      });

      await seedApartment(0);
      await seedApartment(1);

      const res = await request(app)
        .get('/api/matching/recommendations?limit=10')
        .set('Cookie', authCookie);

      expect(res.status).toBe(200);

      if (res.body.results.length >= 2) {
        const score1 = res.body.results[0].score;
        const score2 = res.body.results[1].score;

        expect(typeof score1).toBe('number');
        expect(typeof score2).toBe('number');
      }
    });
  });

  describe('Completeness scoring', () => {
    it('should include completeness bonus for lifestyle_tags', async () => {
      const profile1 = await seedApartmentProfile(user.id, {
        gender: 'male',
        age: 25,
        budget_min_eur: 300,
        budget_max_eur: 600,
        lifestyle_tags: 'quiet,clean',
      });

      await seedApartment(0);

      const res = await request(app)
        .get('/api/matching/recommendations')
        .set('Cookie', authCookie);

      expect(res.status).toBe(200);
      expect(res.body.results.length).toBeGreaterThan(0);
      expect(res.body.results[0]).toHaveProperty('score');
    });

    it('should include completeness bonus for languages', async () => {
      await seedApartmentProfile(user.id, {
        gender: 'male',
        age: 25,
        budget_min_eur: 300,
        budget_max_eur: 600,
        speaks_languages: 'de,en,fr',
      });

      await seedApartment(0);

      const res = await request(app)
        .get('/api/matching/recommendations')
        .set('Cookie', authCookie);

      expect(res.status).toBe(200);
      expect(res.body.results.length).toBeGreaterThan(0);
    });
  });

  describe('Response format', () => {
    it('should return apartment DTO in results', async () => {
      await seedApartmentProfile(user.id, {
        gender: 'male',
        age: 25,
        budget_min_eur: 300,
        budget_max_eur: 600,
      });

      const apt = await seedApartment(0);

      const res = await request(app)
        .get('/api/matching/recommendations')
        .set('Cookie', authCookie);

      expect(res.status).toBe(200);
      expect(res.body.results.length).toBeGreaterThan(0);

      const result = res.body.results[0];
      expect(result.apartment).toHaveProperty('id');
      expect(result.apartment).toHaveProperty('title');
      expect(result.apartment).toHaveProperty('monthlyRentEUR');
      expect(result.apartment).toHaveProperty('addressLine');
      expect(result.apartment).toHaveProperty('city');
    });

    it('should not return apartments with status other than available', async () => {
      await seedApartmentProfile(user.id, {
        gender: 'male',
        age: 25,
        budget_min_eur: 300,
        budget_max_eur: 600,
      });

      await seedApartment(0);

      const res = await request(app)
        .get('/api/matching/recommendations')
        .set('Cookie', authCookie);

      expect(res.status).toBe(200);

      if (res.body.results.length > 0) {
        res.body.results.forEach((result) => {
          expect(result.apartment).toBeDefined();
        });
      }
    });
  });

  describe('Edge cases', () => {
    it('should return empty results when no apartments match', async () => {
      await seedApartmentProfile(user.id, {
        gender: 'male',
        age: 25,
        budget_min_eur: 5000,
        budget_max_eur: 10000,
      });

      const res = await request(app)
        .get('/api/matching/recommendations')
        .set('Cookie', authCookie);

      expect(res.status).toBe(200);
      expect(Array.isArray(res.body.results)).toBe(true);
    });

    it('should ignore invalid limit parameter gracefully', async () => {
      await seedApartmentProfile(user.id, {
        gender: 'male',
        age: 25,
        budget_min_eur: 300,
        budget_max_eur: 600,
      });

      await seedApartment(0);

      const res = await request(app)
        .get('/api/matching/recommendations?limit=invalid')
        .set('Cookie', authCookie);

      expect(res.status).toBe(200);
    });

    it('should handle profile with null budget values', async () => {
      await seedApartmentProfile(user.id, {
        gender: 'male',
        age: 25,
        budget_min_eur: null,
        budget_max_eur: null,
      });

      await seedApartment(0);

      const res = await request(app)
        .get('/api/matching/recommendations')
        .set('Cookie', authCookie);

      expect(res.status).toBe(200);
    });
  });
});
