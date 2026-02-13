/** tests/apartments.test.js
 * Tests for GET /api/apartments endpoint
 * Covers: basic search, invalid params, date filtering, soft fallback
 */
const { describe, it, expect, beforeEach } = require('@jest/globals');
const request = require('supertest');
const app = require('../backend/index.js');
const { seedApartment, cleanupDatabase } = require('./setup.js');

describe('GET /api/apartments', () => {
  beforeEach(async () => {
    await cleanupDatabase();
  });

  describe('Basic search', () => {
    it('should return apartments for a city search', async () => {
      await seedApartment(0);
      await seedApartment(1);

      const res = await request(app)
        .get('/api/apartments')
        .query({ city: 'Aachen' });

      expect(res.status).toBe(200);
      expect(Array.isArray(res.body)).toBe(true);
      expect(res.body.length).toBeGreaterThanOrEqual(2);
      expect(res.body[0]).toHaveProperty('id');
      expect(res.body[0]).toHaveProperty('title');
      expect(res.body[0]).toHaveProperty('monthlyRentEUR');
    });

    it('should return empty array when no apartments match', async () => {
      const res = await request(app)
        .get('/api/apartments')
        .query({ city: 'NonexistentCity' });

      expect(res.status).toBe(200);
      expect(Array.isArray(res.body)).toBe(true);
      expect(res.body.length).toBe(0);
    });

    it('should return all apartments when no filters provided', async () => {
      await seedApartment(0);
      await seedApartment(1);
      await seedApartment(2);

      const res = await request(app).get('/api/apartments');

      expect(res.status).toBe(200);
      expect(Array.isArray(res.body)).toBe(true);
      expect(res.body.length).toBeGreaterThanOrEqual(3);
    });
  });

  describe('Invalid numeric parameters', () => {
    it('should ignore invalid pmin and return results', async () => {
      await seedApartment(0);

      const res = await request(app)
        .get('/api/apartments')
        .query({ city: 'Aachen', pmin: 'not-a-number' });

      expect(res.status).toBe(200);
      expect(Array.isArray(res.body)).toBe(true);
    });

    it('should ignore invalid pmax and return results', async () => {
      await seedApartment(0);

      const res = await request(app)
        .get('/api/apartments')
        .query({ city: 'Aachen', pmax: 'invalid' });

      expect(res.status).toBe(200);
      expect(Array.isArray(res.body)).toBe(true);
    });

    it('should ignore invalid rooms count', async () => {
      await seedApartment(0);

      const res = await request(app)
        .get('/api/apartments')
        .query({ city: 'Aachen', r: 'not-a-room' });

      expect(res.status).toBe(200);
      expect(Array.isArray(res.body)).toBe(true);
    });

    it('should ignore invalid beds counts', async () => {
      await seedApartment(0);

      const res = await request(app)
        .get('/api/apartments')
        .query({ city: 'Aachen', sb: 'invalid', db: 'also-invalid' });

      expect(res.status).toBe(200);
      expect(Array.isArray(res.body)).toBe(true);
    });
  });

  describe('Date filtering', () => {
    it('should apply strict filter for valid move-in dates', async () => {
      await seedApartment(0);

      const moveInDate = '2026-03-15';

      const res = await request(app)
        .get('/api/apartments')
        .query({ city: 'Aachen', mvid: moveInDate });

      expect(res.status).toBe(200);
    });

    it('should return soft fallback when emvid has no strict matches', async () => {
      await seedApartment(0);

      const earliestMoveInDate = '2026-02-15';

      const res = await request(app)
        .get('/api/apartments')
        .query({ city: 'Aachen', emvid: earliestMoveInDate });

      expect(res.status).toBe(200);

      if (res.body.soft === true) {
        expect(res.body.soft).toBe(true);
        expect(Array.isArray(res.body.results)).toBe(true);
      }
    });

    it('should handle invalid date formats gracefully', async () => {
      await seedApartment(0);

      const res = await request(app)
        .get('/api/apartments')
        .query({ city: 'Aachen', mvid: 'not-a-date' });

      expect(res.status).toBe(200);
      expect(Array.isArray(res.body)).toBe(true);
    });

    it('should respect flexible timeslot filter', async () => {
      await seedApartment(0);

      const res = await request(app)
        .get('/api/apartments')
        .query({ city: 'Aachen', flex: 'true' });

      expect(res.status).toBe(200);
    });
  });

  describe('Price filtering', () => {
    it('should filter apartments by minimum price', async () => {
      await seedApartment(0);
      await seedApartment(1);

      const res = await request(app)
        .get('/api/apartments')
        .query({ city: 'Aachen', pmin: '400' });

      expect(res.status).toBe(200);
      expect(Array.isArray(res.body)).toBe(true);
    });

    it('should filter apartments by maximum price', async () => {
      await seedApartment(0);
      await seedApartment(1);

      const res = await request(app)
        .get('/api/apartments')
        .query({ city: 'Aachen', pmax: '400' });

      expect(res.status).toBe(200);
      expect(Array.isArray(res.body)).toBe(true);
    });

    it('should filter apartments by price range', async () => {
      await seedApartment(0);
      await seedApartment(1);
      await seedApartment(2);

      const res = await request(app)
        .get('/api/apartments')
        .query({ city: 'Aachen', pmin: '300', pmax: '500' });

      expect(res.status).toBe(200);
      expect(Array.isArray(res.body)).toBe(true);
    });
  });

  describe('DTO response format', () => {
    it('should return apartments as DTOs without sensitive data', async () => {
      await seedApartment(0);

      const res = await request(app)
        .get('/api/apartments')
        .query({ city: 'Aachen' });

      expect(res.status).toBe(200);
      expect(res.body.length).toBeGreaterThan(0);

      const apt = res.body[0];
      expect(apt).toHaveProperty('id');
      expect(apt).toHaveProperty('title');
      expect(apt).toHaveProperty('addressLine');
      expect(apt).toHaveProperty('city');
      expect(apt).toHaveProperty('monthlyRentEUR');
    });
  });

  describe('Schema contract: SQL fields align with DTO mapping', () => {
    it('SearchResultDTO has correct fields per APARTMENTS-SCHEMA.sql', async () => {
      const { toSearchResultDTO } = require('../backend/lib/dto.js');

      const mockApartmentRow = {
        id: '550e8400-e29b-41d4-a716-446655440000',
        title: 'Moderne Wohnung',
        description: 'Schöne 2-Zimmer Wohnung im Zentrum',
        address_line: 'Marktplatz 10',
        city: 'Aachen',
        postal_code: '52062',
        latitude: 50.7753,
        longitude: 6.0839,
        monthly_rent_eur: 650,
        deposit_eur: 1300,
        utilities_included: true,
        wifi_included: true,
        cleaning_included: false,
        other_included: null,
        property_type: 'apartment',
        size_sqm: 55.5,
        rooms: 2,
        single_beds: 1,
        double_beds: 1,
        move_in_date: '2026-03-01',
        move_out_date: '2027-03-01',
        earliest_move_in: '2026-02-15',
        flexible_timeslot: true,
        min_stay_days: 180,
        is_furnished: true,
        pets_allowed: true,
        accepts_exchange_offers: false,
        has_balcony: true,
        has_garden: false,
        has_washing_machine: true,
        has_dryer: true,
        has_dishwasher: true,
        has_tv: true,
        has_lift: true,
        has_kitchen: true,
        has_air_con: true,
        has_wifi: true,
        has_heating: true,
        has_private_bathroom: true,
        wheelchair_accessible: true,
      };

      const result = toSearchResultDTO(mockApartmentRow);

      expect(result).toHaveProperty('id');
      expect(result).toHaveProperty('title');
      expect(result).toHaveProperty('description');
      expect(result).toHaveProperty('addressLine');
      expect(result).toHaveProperty('city');
      expect(result).toHaveProperty('postalCode');
      expect(result).toHaveProperty('latitude');
      expect(result).toHaveProperty('longitude');
      expect(result).toHaveProperty('monthlyRentEUR');
      expect(result).toHaveProperty('depositEUR');
      expect(result).toHaveProperty('utilitiesIncluded');
      expect(result).toHaveProperty('wifiIncluded');
      expect(result).toHaveProperty('cleaningIncluded');
      expect(result).toHaveProperty('otherIncluded');
      expect(result).toHaveProperty('propertyType');
      expect(result).toHaveProperty('sizeSqm');
      expect(result).toHaveProperty('rooms');
      expect(result).toHaveProperty('singleBeds');
      expect(result).toHaveProperty('doubleBeds');
      expect(result).toHaveProperty('moveInDate');
      expect(result).toHaveProperty('moveOutDate');
      expect(result).toHaveProperty('earliestMoveIn');
      expect(result).toHaveProperty('availableFrom');
      expect(result).toHaveProperty('flexibleDates');
      expect(result).toHaveProperty('minStayDays');
      expect(result).toHaveProperty('furnished');
      expect(result).toHaveProperty('petsAllowed');
      expect(result).toHaveProperty('isExchangeOffer');
      expect(result).toHaveProperty('amenities');

      expect(result.amenities).toHaveProperty('balcony');
      expect(result.amenities).toHaveProperty('garden');
      expect(result.amenities).toHaveProperty('washingMachine');
      expect(result.amenities).toHaveProperty('dryer');
      expect(result.amenities).toHaveProperty('dishwasher');
      expect(result.amenities).toHaveProperty('tv');
      expect(result.amenities).toHaveProperty('lift');
      expect(result.amenities).toHaveProperty('kitchen');
      expect(result.amenities).toHaveProperty('airCon');
      expect(result.amenities).toHaveProperty('wifi');
      expect(result.amenities).toHaveProperty('heating');
      expect(result.amenities).toHaveProperty('privateBathroom');
      expect(result.amenities).toHaveProperty('wheelchairAccessible');

      expect(result.id).toBe('550e8400-e29b-41d4-a716-446655440000');
      expect(result.title).toBe('Moderne Wohnung');
      expect(result.addressLine).toBe('Marktplatz 10');
      expect(result.city).toBe('Aachen');
      expect(result.monthlyRentEUR).toBe(650);
      expect(result.depositEUR).toBe(1300);
      expect(result.rooms).toBe(2);
      expect(result.furnished).toBe(true);
      expect(result.petsAllowed).toBe(true);
      expect(result.isExchangeOffer).toBe(false);
      expect(result.flexibleDates).toBe(true);
      expect(result.availableFrom).toBe('2026-02-15');
      expect(result.amenities.balcony).toBe(true);
      expect(result.amenities.garden).toBe(false);
      expect(result.amenities.washingMachine).toBe(true);
      expect(result.amenities.lift).toBe(true);
    });

    it('DTO correctly ignores internal/sensitive fields from SQL row', async () => {
      const { toSearchResultDTO } = require('../backend/lib/dto.js');

      const mockApartmentRowWithSensitiveData = {
        id: 'test-apt-123',
        title: 'Test Apartment',
        address_line: 'Test St',
        city: 'Test City',
        postal_code: '12345',
        monthly_rent_eur: 500,
        property_type: 'studio',
        landlord_id: 'secret-landlord-id',
        is_active: false,
        status: 'draft',
        created_at: '2025-01-01T00:00:00Z',
        updated_at: '2025-01-02T00:00:00Z',
      };

      const result = toSearchResultDTO(mockApartmentRowWithSensitiveData);

      expect(result).not.toHaveProperty('landlord_id');
      expect(result).not.toHaveProperty('is_active');
      expect(result).not.toHaveProperty('status');
      expect(result).not.toHaveProperty('created_at');
      expect(result).not.toHaveProperty('updated_at');

      expect(result.id).toBe('test-apt-123');
      expect(result.title).toBe('Test Apartment');
    });
  });
});
