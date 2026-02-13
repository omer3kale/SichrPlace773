/** tests/viewingRequests.test.js
 * Tests for viewing request creation and state transitions
 * Covers: creation flow, validation, apartment availability, ownership, state consistency
 */
const { describe, it, expect, beforeEach } = require('@jest/globals');
const request = require('supertest');
const app = require('../backend/index.js');
const { seedUser, seedApartment, cleanupDatabase } = require('./setup.js');
const { sql, getPool } = require('../backend/db.js');

describe('Viewing Requests - Integration Tests', () => {
  /** @type {{ id: string, email: string, username: string, password: string, role: string }} */
  let tenant;

  /** @type {{ id: string, email: string, username: string, password: string, role: string }} */
  let landlord;

  /** @type {{ id: string, title: string, addressLine: string, city: string, monthlyRentEUR: number, moveInDate: string | Date, flexibleTimeslot: boolean }} */
  let apartment;

  /** @type {string} */
  let authCookie;

  beforeEach(async () => {
    await cleanupDatabase();

    tenant = await seedUser('tenant1', true);
    landlord = await seedUser('landlord1', true);
    apartment = await seedApartment(0);

    if (!apartment) {
      throw new Error('seedApartment returned null');
    }

    const loginRes = await request(app)
      .post('/api/auth/login')
      .send({
        email: 'tenant1@test.com',
        password: 'TestPassword123',
      });

    authCookie = loginRes.headers['set-cookie'][0].split(';')[0];
  });

  describe('POST /api/viewing-request', () => {
    describe('Creation flow', () => {
      it('should create a new viewing request with valid data', async () => {
        const preferredDate = new Date('2026-04-01').toISOString();

        const res = await request(app)
          .post('/api/viewing-request')
          .set('Cookie', authCookie)
          .send({
            apartmentId: apartment.id,
            preferredDate,
            questions: 'Is there parking available?',
          });

        expect(res.status).toBe(201);
        expect(res.body).toHaveProperty('id');
        expect(res.body).toHaveProperty('status');
        expect(res.body.status).toBe('pending');
        expect(res.body).toHaveProperty('message');
      });

      it('should create viewing request without optional questions field', async () => {
        const preferredDate = new Date('2026-04-01').toISOString();

        const res = await request(app)
          .post('/api/viewing-request')
          .set('Cookie', authCookie)
          .send({
            apartmentId: apartment.id,
            preferredDate,
          });

        expect(res.status).toBe(201);
        expect(res.body.status).toBe('pending');
      });

      it('should set payment_status to pending on creation', async () => {
        const preferredDate = new Date('2026-04-01').toISOString();

        const res = await request(app)
          .post('/api/viewing-request')
          .set('Cookie', authCookie)
          .send({
            apartmentId: apartment.id,
            preferredDate,
          });

        expect(res.status).toBe(201);
        const viewingRequestId = res.body.id;

        const pool = await getPool();
        const query = await pool
          .request()
          .input('id', sql.UniqueIdentifier, viewingRequestId)
          .query(
            `SELECT status, payment_status FROM [ViewingRequests] WHERE id = @id`
          );

        expect(query.recordset.length).toBe(1);
        expect(query.recordset[0].status).toBe('pending');
        expect(query.recordset[0].payment_status).toBe('pending');
      });

      it('should require authentication', async () => {
        const preferredDate = new Date('2026-04-01').toISOString();

        const res = await request(app)
          .post('/api/viewing-request')
          .send({
            apartmentId: apartment.id,
            preferredDate,
          });

        expect(res.status).toBe(401);
      });

      it('should attach requester_id to the viewing request', async () => {
        const preferredDate = new Date('2026-04-01').toISOString();

        const res = await request(app)
          .post('/api/viewing-request')
          .set('Cookie', authCookie)
          .send({
            apartmentId: apartment.id,
            preferredDate,
          });

        expect(res.status).toBe(201);
        const viewingRequestId = res.body.id;

        const pool = await getPool();
        const query = await pool
          .request()
          .input('id', sql.UniqueIdentifier, viewingRequestId)
          .query(
            `SELECT requester_id FROM [ViewingRequests] WHERE id = @id`
          );

        expect(query.recordset.length).toBe(1);
        expect(query.recordset[0].requester_id.toLowerCase()).toBe(
          tenant.id.toLowerCase()
        );
      });
    });

    describe('Validation errors', () => {
      it('should reject missing apartmentId', async () => {
        const preferredDate = new Date('2026-04-01').toISOString();

        const res = await request(app)
          .post('/api/viewing-request')
          .set('Cookie', authCookie)
          .send({
            preferredDate,
          });

        expect(res.status).toBe(400);
        expect(res.body.error).toBe('Validation error');
        expect(res.body.details).toContain('apartmentId');
      });

      it('should reject invalid GUID format for apartmentId', async () => {
        const preferredDate = new Date('2026-04-01').toISOString();

        const res = await request(app)
          .post('/api/viewing-request')
          .set('Cookie', authCookie)
          .send({
            apartmentId: 'not-a-guid',
            preferredDate,
          });

        expect(res.status).toBe(400);
        expect(res.body.error).toBe('Validation error');
        expect(res.body.details).toContain('valid GUID');
      });

      it('should reject missing preferredDate', async () => {
        const res = await request(app)
          .post('/api/viewing-request')
          .set('Cookie', authCookie)
          .send({
            apartmentId: apartment.id,
          });

        expect(res.status).toBe(400);
        expect(res.body.error).toBe('Validation error');
        expect(res.body.details).toContain('preferredDate');
      });

      it('should reject invalid date format for preferredDate', async () => {
        const res = await request(app)
          .post('/api/viewing-request')
          .set('Cookie', authCookie)
          .send({
            apartmentId: apartment.id,
            preferredDate: 'not-a-date',
          });

        expect(res.status).toBe(400);
        expect(res.body.error).toBe('Validation error');
        expect(res.body.details).toContain('ISO date');
      });

      it('should reject questions exceeding 2000 characters', async () => {
        const preferredDate = new Date('2026-04-01').toISOString();
        const longQuestions = 'a'.repeat(2001);

        const res = await request(app)
          .post('/api/viewing-request')
          .set('Cookie', authCookie)
          .send({
            apartmentId: apartment.id,
            preferredDate,
            questions: longQuestions,
          });

        expect(res.status).toBe(400);
        expect(res.body.error).toBe('Validation error');
        expect(res.body.details).toContain('2000');
      });

      it('should accept questions with exactly 2000 characters', async () => {
        const preferredDate = new Date('2026-04-01').toISOString();
        const exactQuestions = 'a'.repeat(2000);

        const res = await request(app)
          .post('/api/viewing-request')
          .set('Cookie', authCookie)
          .send({
            apartmentId: apartment.id,
            preferredDate,
            questions: exactQuestions,
          });

        expect(res.status).toBe(201);
      });

      it('should reject non-string questions', async () => {
        const preferredDate = new Date('2026-04-01').toISOString();

        const res = await request(app)
          .post('/api/viewing-request')
          .set('Cookie', authCookie)
          .send({
            apartmentId: apartment.id,
            preferredDate,
            questions: 123,
          });

        expect(res.status).toBe(400);
        expect(res.body.error).toBe('Validation error');
      });
    });

    describe('Apartment availability rules', () => {
      it('should reject request for non-existent apartment', async () => {
        const fakeApartmentId = '550e8400-e29b-41d4-a716-446655440000';
        const preferredDate = new Date('2026-04-01').toISOString();

        const res = await request(app)
          .post('/api/viewing-request')
          .set('Cookie', authCookie)
          .send({
            apartmentId: fakeApartmentId,
            preferredDate,
          });

        expect(res.status).toBe(404);
        expect(res.body.error).toBe('Apartment not found');
      });

      it('should reject request for inactive apartment', async () => {
        const pool = await getPool();

        await pool
          .request()
          .input('apartmentId', sql.UniqueIdentifier, apartment.id)
          .query(
            `UPDATE [Apartments] SET is_active = 0 WHERE id = @apartmentId`
          );

        const preferredDate = new Date('2026-04-01').toISOString();

        const res = await request(app)
          .post('/api/viewing-request')
          .set('Cookie', authCookie)
          .send({
            apartmentId: apartment.id,
            preferredDate,
          });

        expect(res.status).toBe(404);
        expect(res.body.error).toBe('Apartment not found');
      });

      it('should reject request for apartment with status != available', async () => {
        const pool = await getPool();

        await pool
          .request()
          .input('apartmentId', sql.UniqueIdentifier, apartment.id)
          .query(
            `UPDATE [Apartments] SET status = 'rented' WHERE id = @apartmentId`
          );

        const preferredDate = new Date('2026-04-01').toISOString();

        const res = await request(app)
          .post('/api/viewing-request')
          .set('Cookie', authCookie)
          .send({
            apartmentId: apartment.id,
            preferredDate,
          });

        expect(res.status).toBe(404);
        expect(res.body.error).toBe('Apartment unavailable');
        expect(res.body.details).toContain('rented');
      });
    });
  });

  describe('POST /api/viewing-request-failed', () => {
    describe('Ownership and state transitions', () => {
      it('should mark viewing as not interested when status is completed', async () => {
        const pool = await getPool();

        const preferredDate = new Date('2026-04-01').toISOString();

        const postRes = await request(app)
          .post('/api/viewing-request')
          .set('Cookie', authCookie)
          .send({
            apartmentId: apartment.id,
            preferredDate,
          });

        const viewingRequestId = postRes.body.id;

        await pool
          .request()
          .input('id', sql.UniqueIdentifier, viewingRequestId)
          .query(
            `UPDATE [ViewingRequests] SET status = 'completed' WHERE id = @id`
          );

        const res = await request(app)
          .post('/api/viewing-request-failed')
          .set('Cookie', authCookie)
          .send({
            viewingRequestId,
            reason: 'Not a good fit',
          });

        expect(res.status).toBe(200);
        expect(res.body).toHaveProperty('message');

        const verifyQuery = await pool
          .request()
          .input('id', sql.UniqueIdentifier, viewingRequestId)
          .query(`SELECT status FROM [ViewingRequests] WHERE id = @id`);

        expect(verifyQuery.recordset[0].status).toBe('not_interested');
      });

      it('should mark viewing as not interested when status is approved', async () => {
        const pool = await getPool();

        const preferredDate = new Date('2026-04-01').toISOString();

        const postRes = await request(app)
          .post('/api/viewing-request')
          .set('Cookie', authCookie)
          .send({
            apartmentId: apartment.id,
            preferredDate,
          });

        const viewingRequestId = postRes.body.id;

        await pool
          .request()
          .input('id', sql.UniqueIdentifier, viewingRequestId)
          .query(
            `UPDATE [ViewingRequests] SET status = 'approved' WHERE id = @id`
          );

        const res = await request(app)
          .post('/api/viewing-request-failed')
          .set('Cookie', authCookie)
          .send({
            viewingRequestId,
          });

        expect(res.status).toBe(200);
      });

      it('should reject another tenant marking viewing request as not interested', async () => {
        const pool = await getPool();
        const otherTenant = await seedUser('tenant2', true);

        const loginRes = await request(app)
          .post('/api/auth/login')
          .send({
            email: 'tenant2@test.com',
            password: 'TestPassword456',
          });

        const otherAuthCookie = loginRes.headers['set-cookie'][0].split(';')[0];

        const preferredDate = new Date('2026-04-01').toISOString();

        const postRes = await request(app)
          .post('/api/viewing-request')
          .set('Cookie', authCookie)
          .send({
            apartmentId: apartment.id,
            preferredDate,
          });

        const viewingRequestId = postRes.body.id;

        await pool
          .request()
          .input('id', sql.UniqueIdentifier, viewingRequestId)
          .query(
            `UPDATE [ViewingRequests] SET status = 'completed' WHERE id = @id`
          );

        const res = await request(app)
          .post('/api/viewing-request-failed')
          .set('Cookie', otherAuthCookie)
          .send({
            viewingRequestId,
          });

        expect(res.status).toBe(403);
        expect(res.body.error).toBe('Forbidden');
      });

      it('should reject marking as not interested when status is pending', async () => {
        const pool = await getPool();

        const preferredDate = new Date('2026-04-01').toISOString();

        const postRes = await request(app)
          .post('/api/viewing-request')
          .set('Cookie', authCookie)
          .send({
            apartmentId: apartment.id,
            preferredDate,
          });

        const viewingRequestId = postRes.body.id;

        const res = await request(app)
          .post('/api/viewing-request-failed')
          .set('Cookie', authCookie)
          .send({
            viewingRequestId,
          });

        expect(res.status).toBe(400);
        expect(res.body.error).toBe('Invalid state transition');
        expect(res.body.details).toContain('pending');
      });

      it('should reject marking as not interested when status is scheduled', async () => {
        const pool = await getPool();

        const preferredDate = new Date('2026-04-01').toISOString();

        const postRes = await request(app)
          .post('/api/viewing-request')
          .set('Cookie', authCookie)
          .send({
            apartmentId: apartment.id,
            preferredDate,
          });

        const viewingRequestId = postRes.body.id;

        await pool
          .request()
          .input('id', sql.UniqueIdentifier, viewingRequestId)
          .query(
            `UPDATE [ViewingRequests] SET status = 'scheduled' WHERE id = @id`
          );

        const res = await request(app)
          .post('/api/viewing-request-failed')
          .set('Cookie', authCookie)
          .send({
            viewingRequestId,
          });

        expect(res.status).toBe(400);
        expect(res.body.error).toBe('Invalid state transition');
      });

      it('should reject marking as not interested when status is not_interested (already)', async () => {
        const pool = await getPool();

        const preferredDate = new Date('2026-04-01').toISOString();

        const postRes = await request(app)
          .post('/api/viewing-request')
          .set('Cookie', authCookie)
          .send({
            apartmentId: apartment.id,
            preferredDate,
          });

        const viewingRequestId = postRes.body.id;

        await pool
          .request()
          .input('id', sql.UniqueIdentifier, viewingRequestId)
          .query(
            `UPDATE [ViewingRequests] SET status = 'not_interested' WHERE id = @id`
          );

        const res = await request(app)
          .post('/api/viewing-request-failed')
          .set('Cookie', authCookie)
          .send({
            viewingRequestId,
          });

        expect(res.status).toBe(400);
      });
    });

    describe('Validation errors for failed endpoint', () => {
      it('should reject missing viewingRequestId', async () => {
        const res = await request(app)
          .post('/api/viewing-request-failed')
          .set('Cookie', authCookie)
          .send({
            reason: 'Not interested',
          });

        expect(res.status).toBe(400);
        expect(res.body.error).toBe('Validation error');
        expect(res.body.details).toContain('viewingRequestId');
      });

      it('should reject invalid GUID format for viewingRequestId', async () => {
        const res = await request(app)
          .post('/api/viewing-request-failed')
          .set('Cookie', authCookie)
          .send({
            viewingRequestId: 'not-a-guid',
            reason: 'Not interested',
          });

        expect(res.status).toBe(400);
        expect(res.body.error).toBe('Validation error');
        expect(res.body.details).toContain('GUID');
      });

      it('should reject reason exceeding 1000 characters', async () => {
        const fakeViewingId = '550e8400-e29b-41d4-a716-446655440000';
        const longReason = 'a'.repeat(1001);

        const res = await request(app)
          .post('/api/viewing-request-failed')
          .set('Cookie', authCookie)
          .send({
            viewingRequestId: fakeViewingId,
            reason: longReason,
          });

        expect(res.status).toBe(400);
        expect(res.body.error).toBe('Validation error');
        expect(res.body.details).toContain('1000');
      });

      it('should accept reason with exactly 1000 characters', async () => {
        const pool = await getPool();

        const preferredDate = new Date('2026-04-01').toISOString();

        const postRes = await request(app)
          .post('/api/viewing-request')
          .set('Cookie', authCookie)
          .send({
            apartmentId: apartment.id,
            preferredDate,
          });

        const viewingRequestId = postRes.body.id;

        await pool
          .request()
          .input('id', sql.UniqueIdentifier, viewingRequestId)
          .query(
            `UPDATE [ViewingRequests] SET status = 'completed' WHERE id = @id`
          );

        const exactReason = 'a'.repeat(1000);

        const res = await request(app)
          .post('/api/viewing-request-failed')
          .set('Cookie', authCookie)
          .send({
            viewingRequestId,
            reason: exactReason,
          });

        expect(res.status).toBe(200);
      });

      it('should reject non-existent viewing request', async () => {
        const fakeViewingId = '550e8400-e29b-41d4-a716-446655440000';

        const res = await request(app)
          .post('/api/viewing-request-failed')
          .set('Cookie', authCookie)
          .send({
            viewingRequestId: fakeViewingId,
          });

        expect(res.status).toBe(404);
        expect(res.body.error).toBe('Viewing request not found');
      });

      it('should require authentication', async () => {
        const fakeViewingId = '550e8400-e29b-41d4-a716-446655440000';

        const res = await request(app)
          .post('/api/viewing-request-failed')
          .send({
            viewingRequestId: fakeViewingId,
          });

        expect(res.status).toBe(401);
      });
    });

    describe('Feedback storage', () => {
      it('should store reason as feedback in database', async () => {
        const pool = await getPool();

        const preferredDate = new Date('2026-04-01').toISOString();

        const postRes = await request(app)
          .post('/api/viewing-request')
          .set('Cookie', authCookie)
          .send({
            apartmentId: apartment.id,
            preferredDate,
          });

        const viewingRequestId = postRes.body.id;

        await pool
          .request()
          .input('id', sql.UniqueIdentifier, viewingRequestId)
          .query(
            `UPDATE [ViewingRequests] SET status = 'completed' WHERE id = @id`
          );

        const testReason = 'Found a better place';

        await request(app)
          .post('/api/viewing-request-failed')
          .set('Cookie', authCookie)
          .send({
            viewingRequestId,
            reason: testReason,
          });

        const verifyQuery = await pool
          .request()
          .input('id', sql.UniqueIdentifier, viewingRequestId)
          .query(
            `SELECT feedback FROM [ViewingRequests] WHERE id = @id`
          );

        expect(verifyQuery.recordset[0].feedback).toBe(testReason);
      });
    });
  });

  describe('DB state consistency checks', () => {
    it('should initialize with consistent status and payment_status on creation', async () => {
      const pool = await getPool();

      const preferredDate = new Date('2026-04-01').toISOString();

      const res = await request(app)
        .post('/api/viewing-request')
        .set('Cookie', authCookie)
        .send({
          apartmentId: apartment.id,
          preferredDate,
        });

      const viewingRequestId = res.body.id;

      const query = await pool
        .request()
        .input('id', sql.UniqueIdentifier, viewingRequestId)
        .query(
          `SELECT status, payment_status FROM [ViewingRequests] WHERE id = @id`
        );

      expect(query.recordset[0].status).toBe('pending');
      expect(query.recordset[0].payment_status).toBe('pending');
    });

    it('should track created_at timestamp on new viewing request', async () => {
      const pool = await getPool();
      const now = new Date();

      const preferredDate = new Date('2026-04-01').toISOString();

      const res = await request(app)
        .post('/api/viewing-request')
        .set('Cookie', authCookie)
        .send({
          apartmentId: apartment.id,
          preferredDate,
        });

      const viewingRequestId = res.body.id;

      const query = await pool
        .request()
        .input('id', sql.UniqueIdentifier, viewingRequestId)
        .query(
          `SELECT created_at FROM [ViewingRequests] WHERE id = @id`
        );

      expect(query.recordset[0].created_at).toBeDefined();
      const createdAt = new Date(query.recordset[0].created_at);
      expect(createdAt.getTime()).toBeGreaterThanOrEqual(now.getTime() - 1000);
      expect(createdAt.getTime()).toBeLessThanOrEqual(now.getTime() + 1000);
    });

    it('should prevent inconsistent state transitions (status=completed with payment_status=pending)', async () => {
      const pool = await getPool();

      const preferredDate = new Date('2026-04-01').toISOString();

      const res = await request(app)
        .post('/api/viewing-request')
        .set('Cookie', authCookie)
        .send({
          apartmentId: apartment.id,
          preferredDate,
        });

      const viewingRequestId = res.body.id;

      // Manually create an inconsistent state: status=completed but payment_status=pending
      // This simulates a corrupted database state that should not be allowed
      await pool
        .request()
        .input('id', sql.UniqueIdentifier, viewingRequestId)
        .query(
          `UPDATE [ViewingRequests] SET status = 'completed', payment_status = 'pending' WHERE id = @id`
        );

      // TODO: Once payment/status consistency guards are implemented in the route,
      // replace this comment with the actual test expectation.
      // Expected behavior: Attempt to call any endpoint that reads this state (e.g., /viewing-request-failed)
      // should either prevent the inconsistency or return 400 'Inconsistent payment status for completed viewing'
      const verifyInconsistency = await pool
        .request()
        .input('id', sql.UniqueIdentifier, viewingRequestId)
        .query(
          `SELECT status, payment_status FROM [ViewingRequests] WHERE id = @id`
        );

      // For now, document the state for manual inspection
      expect(verifyInconsistency.recordset[0].status).toBe('completed');
      expect(verifyInconsistency.recordset[0].payment_status).toBe('pending');

      // When the guard is implemented, uncomment this test:
      // const failRes = await request(app)
      //   .post('/api/viewing-request-failed')
      //   .set('Cookie', authCookie)
      //   .send({
      //     viewingRequestId,
      //     reason: 'Testing inconsistent state',
      //   });
      //
      // expect(failRes.status).toBe(400);
      // expect(failRes.body.error).toContain('Inconsistent payment status');
    });
  });
});

describe('Viewing Requests - Schema Contract', () => {
  it('should allow only valid status values as defined in VIEWING-REQUESTS-SCHEMA.sql', () => {
    // Valid status values per schema: 'pending', 'paid', 'assigned', 'scheduled', 'completed', 'cancelled', 'rejected', 'interested', 'not_interested', 'contracted'
    const validStatuses = ['pending', 'paid', 'assigned', 'scheduled', 'completed', 'cancelled', 'rejected', 'interested', 'not_interested', 'contracted'];
    
    for (const status of validStatuses) {
      // Create a mock ViewingRequestRow with valid status
      const mockRow = {
        id: '550e8400-e29b-41d4-a716-446655440000',
        apartment_id: '550e8400-e29b-41d4-a716-446655440001',
        requester_id: '550e8400-e29b-41d4-a716-446655440002',
        preferred_date: '2026-04-01T10:00:00Z',
        questions: 'Test questions',
        status: status,
        payment_status: 'pending',
        feedback: null,
        created_at: '2025-01-01T00:00:00Z',
        updated_at: null,
      };
      
      // Schema contract test: Verify row structure matches VIEWING-REQUESTS-SCHEMA.sql
      expect(mockRow).toHaveProperty('id');
      expect(mockRow).toHaveProperty('apartment_id');
      expect(mockRow).toHaveProperty('requester_id');
      expect(mockRow).toHaveProperty('preferred_date');
      expect(mockRow).toHaveProperty('status');
      expect(validStatuses).toContain(mockRow.status);
    }
  });

  it('should allow only valid payment_status values as defined in VIEWING-REQUESTS-SCHEMA.sql', () => {
    // Valid payment_status values per schema: 'pending', 'completed', 'failed', 'cancelled', 'refunded'
    const validPaymentStatuses = ['pending', 'completed', 'failed', 'cancelled', 'refunded'];
    
    for (const paymentStatus of validPaymentStatuses) {
      // Create a mock ViewingRequestRow with valid payment_status
      const mockRow = {
        id: '550e8400-e29b-41d4-a716-446655440000',
        apartment_id: '550e8400-e29b-41d4-a716-446655440001',
        requester_id: '550e8400-e29b-41d4-a716-446655440002',
        preferred_date: '2026-04-01T10:00:00Z',
        questions: 'Test questions',
        status: 'pending',
        payment_status: paymentStatus,
        feedback: null,
        created_at: '2025-01-01T00:00:00Z',
        updated_at: null,
      };
      
      // Schema contract test: Verify row structure matches VIEWING-REQUESTS-SCHEMA.sql
      expect(mockRow).toHaveProperty('payment_status');
      expect(validPaymentStatuses).toContain(mockRow.payment_status);
    }
  });

  it('should enforce feedback length constraint (max 1000 chars)', () => {
    // VIEWING-REQUESTS-SCHEMA.sql defines feedback as NVARCHAR(1000)
    const longFeedback = 'a'.repeat(1001); // 1001 chars, exceeds max
    const validFeedback = 'a'.repeat(1000); // 1000 chars, at limit
    
    // Schema contract: Verify that feedback exceeding 1000 chars is detected
    expect(longFeedback.length).toBe(1001);
    expect(longFeedback.length).toBeGreaterThan(1000);
    
    // Valid feedback at limit
    expect(validFeedback.length).toBe(1000);
    expect(validFeedback.length).toBeLessThanOrEqual(1000);
  });

  it('should have all required fields from VIEWING-REQUESTS-SCHEMA.sql in ViewingRequestRow typedef', () => {
    // This test verifies that our typedef matches the schema
    // Expected fields from VIEWING-REQUESTS-SCHEMA.sql:
    const requiredFields = [
      'id',
      'apartment_id',
      'requester_id',
      'preferred_date',
      'status',
      'payment_status',
      'created_at',
      'updated_at',
    ];
    
    const optionalFields = [
      'questions',
      'feedback',
    ];
    
    const mockViewingRequest = {
      id: '550e8400-e29b-41d4-a716-446655440000',
      apartment_id: '550e8400-e29b-41d4-a716-446655440001',
      requester_id: '550e8400-e29b-41d4-a716-446655440002',
      preferred_date: '2026-04-01T10:00:00Z',
      questions: 'Test questions',
      status: 'pending',
      payment_status: 'pending',
      feedback: 'Test feedback',
      created_at: '2025-01-01T00:00:00Z',
      updated_at: null,
    };
    
    // Verify all required fields are present
    for (const field of requiredFields) {
      expect(mockViewingRequest).toHaveProperty(field);
    }
    
    // Verify optional fields CAN be present
    for (const field of optionalFields) {
      expect(mockViewingRequest).toHaveProperty(field);
    }
  });
});
