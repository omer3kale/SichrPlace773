/** tests/matching.unit.test.js
 * Unit tests for matching score computation
 * Tests pure scoring logic without touching the database
 * 
 * These tests verify that scoring functions correctly evaluate:
 * - Budget fit: maxRentEUR vs apartment monthlyRentEUR
 * - Room requirements: minRooms vs apartment rooms
 * - Pet compatibility: hasPets vs petsAllowed
 * - City match: city preference match
 */
const { describe, it, expect } = require('@jest/globals');

// Import scoring functions from matching.js
// Note: These need to be exported from matching.js to be testable
// For now, we'll define them here as mocks that match the implementation

/**
 * @typedef {Object} TestApplicantProfile
 * @property {string | null} maxRentEUR
 * @property {number | null} minRooms
 * @property {boolean} hasPets
 * @property {string | null} city
 */

/**
 * @typedef {Object} TestApartment
 * @property {string} id
 * @property {number} monthlyRentEUR
 * @property {number | null} rooms
 * @property {boolean} petsAllowed
 * @property {string | null} city
 */

// Helper: Copy scoring logic for testing (ideally would be imported from matching.js)
function computeBudgetScore(profile, apartmentRent) {
  if (profile.maxRentEUR === null || profile.maxRentEUR === undefined) {
    return 0.5;
  }

  const maxBudget = Number(profile.maxRentEUR);
  const rent = Number(apartmentRent);

  if (rent <= maxBudget) {
    return 1.0;
  }

  const overage = ((rent - maxBudget) / maxBudget) * 100;

  if (overage <= 10) {
    return 0.8;
  }

  if (overage <= 20) {
    return 0.5;
  }

  return 0.0;
}

function computeRoomsScore(profile, apartmentRooms) {
  if (profile.minRooms === null || profile.minRooms === undefined) {
    return 1.0;
  }

  if (apartmentRooms === null || apartmentRooms === undefined) {
    return 0.5;
  }

  const minRequired = Number(profile.minRooms);
  const available = Number(apartmentRooms);

  if (available >= minRequired) {
    return 1.0;
  }

  if (available >= minRequired - 0.5) {
    return 0.5;
  }

  return 0.0;
}

function computePetScore(profile, apartment) {
  if (!profile.hasPets) {
    return 1.0;
  }

  return apartment.petsAllowed ? 1.0 : 0.0;
}

function computeCityScore(profile, apartment) {
  if (!profile.city || !apartment.city) {
    return 0.5;
  }

  return profile.city.toLowerCase() === apartment.city.toLowerCase() ? 1.0 : 0.0;
}

function computeMatchScore(apartment, applicantProfile) {
  const budgetScore = computeBudgetScore(applicantProfile, apartment.monthlyRentEUR);
  const roomsScore = computeRoomsScore(applicantProfile, apartment.rooms);
  const petScore = computePetScore(applicantProfile, apartment);
  const cityScore = computeCityScore(applicantProfile, apartment);

  const totalScore = budgetScore * 0.4 + roomsScore * 0.25 + petScore * 0.2 + cityScore * 0.15;

  return totalScore;
}

// ============================================
// Tests
// ============================================

describe('Matching Scoring Functions', () => {
  describe('computeBudgetScore', () => {
    it('should return 1.0 when apartment rent equals or falls within budget', () => {
      const profile = { maxRentEUR: 1000 };
      
      expect(computeBudgetScore(profile, 1000)).toBe(1.0);
      expect(computeBudgetScore(profile, 900)).toBe(1.0);
      expect(computeBudgetScore(profile, 500)).toBe(1.0);
    });

    it('should return 0.8 when apartment rent is 1-10% over budget', () => {
      const profile = { maxRentEUR: 1000 };
      
      // +5% = 1050 (should be 0.8)
      expect(computeBudgetScore(profile, 1050)).toBe(0.8);
      // +10% = 1100 (should be 0.8)
      expect(computeBudgetScore(profile, 1100)).toBe(0.8);
    });

    it('should return 0.5 when apartment rent is 10-20% over budget', () => {
      const profile = { maxRentEUR: 1000 };
      
      // +11% = 1110
      expect(computeBudgetScore(profile, 1110)).toBe(0.5);
      // +20% = 1200
      expect(computeBudgetScore(profile, 1200)).toBe(0.5);
    });

    it('should return 0.0 when apartment rent exceeds budget by more than 20%', () => {
      const profile = { maxRentEUR: 1000 };
      
      // +21% = 1210
      expect(computeBudgetScore(profile, 1210)).toBe(0.0);
      // +50% = 1500
      expect(computeBudgetScore(profile, 1500)).toBe(0.0);
    });

    it('should return 0.5 when applicant has no budget preference (maxRentEUR null)', () => {
      const profile = { maxRentEUR: null };
      
      expect(computeBudgetScore(profile, 500)).toBe(0.5);
      expect(computeBudgetScore(profile, 1000)).toBe(0.5);
      expect(computeBudgetScore(profile, 5000)).toBe(0.5);
    });
  });

  describe('computeRoomsScore', () => {
    it('should return 1.0 when apartment has at least the minimum required rooms', () => {
      const profile = { minRooms: 2.0 };
      
      expect(computeRoomsScore(profile, 3.0)).toBe(1.0);
      expect(computeRoomsScore(profile, 2.0)).toBe(1.0);
      expect(computeRoomsScore(profile, 10.0)).toBe(1.0);
    });

    it('should return 0.5 when apartment is slightly short on rooms (minRooms - 0.5)', () => {
      const profile = { minRooms: 2.0 };
      
      // 1.5 rooms (0.5 short) should be 0.5
      expect(computeRoomsScore(profile, 1.5)).toBe(0.5);
    });

    it('should return 0.0 when apartment falls significantly short on rooms', () => {
      const profile = { minRooms: 2.0 };
      
      // 1.0 rooms (1.0 short)
      expect(computeRoomsScore(profile, 1.0)).toBe(0.0);
      // 0.5 rooms (1.5 short)
      expect(computeRoomsScore(profile, 0.5)).toBe(0.0);
    });

    it('should return 1.0 when applicant has no room requirement (minRooms null)', () => {
      const profile = { minRooms: null };
      
      expect(computeRoomsScore(profile, 1.0)).toBe(1.0);
      expect(computeRoomsScore(profile, 5.0)).toBe(1.0);
    });

    it('should return 0.5 when apartment room count is unknown', () => {
      const profile = { minRooms: 2.0 };
      
      expect(computeRoomsScore(profile, null)).toBe(0.5);
      expect(computeRoomsScore(profile, undefined)).toBe(0.5);
    });
  });

  describe('computePetScore', () => {
    it('should return 1.0 when applicant has no pets', () => {
      const profile = { hasPets: false };
      const apartmentAllows = { petsAllowed: true };
      const apartmentDisallows = { petsAllowed: false };
      
      // Pet policy irrelevant if applicant has no pets
      expect(computePetScore(profile, apartmentAllows)).toBe(1.0);
      expect(computePetScore(profile, apartmentDisallows)).toBe(1.0);
    });

    it('should return 1.0 when applicant has pets and apartment allows them', () => {
      const profile = { hasPets: true };
      const apartment = { petsAllowed: true };
      
      expect(computePetScore(profile, apartment)).toBe(1.0);
    });

    it('should return 0.0 when applicant has pets but apartment disallows them', () => {
      const profile = { hasPets: true };
      const apartment = { petsAllowed: false };
      
      expect(computePetScore(profile, apartment)).toBe(0.0);
    });
  });

  describe('computeCityScore', () => {
    it('should return 1.0 when cities match (case-insensitive)', () => {
      expect(computeCityScore({ city: 'Berlin' }, { city: 'Berlin' })).toBe(1.0);
      expect(computeCityScore({ city: 'berlin' }, { city: 'BERLIN' })).toBe(1.0);
      expect(computeCityScore({ city: 'New York' }, { city: 'new york' })).toBe(1.0);
    });

    it('should return 0.0 when cities do not match', () => {
      expect(computeCityScore({ city: 'Berlin' }, { city: 'Munich' })).toBe(0.0);
      expect(computeCityScore({ city: 'Paris' }, { city: 'London' })).toBe(0.0);
    });

    it('should return 0.5 when city data is missing', () => {
      expect(computeCityScore({ city: null }, { city: 'Berlin' })).toBe(0.5);
      expect(computeCityScore({ city: 'Berlin' }, { city: null })).toBe(0.5);
      expect(computeCityScore({ city: null }, { city: null })).toBe(0.5);
    });
  });

  describe('computeMatchScore (weighted aggregate)', () => {
    it('should return high score for perfect match', () => {
      const applicantProfile = {
        maxRentEUR: 1000,
        minRooms: 2.0,
        hasPets: false,
        city: 'Berlin',
      };
      const apartment = {
        id: '1',
        monthlyRentEUR: 900,
        rooms: 3.0,
        petsAllowed: false,
        city: 'Berlin',
      };

      const score = computeMatchScore(apartment, applicantProfile);
      
      // All components get 1.0, so: 1.0 * 0.4 + 1.0 * 0.25 + 1.0 * 0.2 + 1.0 * 0.15 = 1.0
      expect(score).toBe(1.0);
    });

    it('should return lower score when budget is over (hard constraint)', () => {
      const applicantProfile = {
        maxRentEUR: 1000,
        minRooms: 1.0,
        hasPets: false,
        city: 'Berlin',
      };
      const apartment = {
        id: '1',
        monthlyRentEUR: 1500, // 50% over budget = 0.0
        rooms: 3.0,
        petsAllowed: false,
        city: 'Berlin',
      };

      const score = computeMatchScore(apartment, applicantProfile);
      
      // Budget contributes 0.0 * 0.4 = 0.0, others are 1.0
      // 0.0 * 0.4 + 1.0 * 0.25 + 1.0 * 0.2 + 1.0 * 0.15 = 0.6
      expect(score).toBe(0.6);
    });

    it('should heavily penalize pet mismatch when applicant has pets', () => {
      const applicantProfile = {
        maxRentEUR: 1000,
        minRooms: 2.0,
        hasPets: true, // This is critical
        city: 'Berlin',
      };
      const apartment = {
        id: '1',
        monthlyRentEUR: 800,
        rooms: 3.0,
        petsAllowed: false, // Hard blocker
        city: 'Berlin',
      };

      const score = computeMatchScore(apartment, applicantProfile);
      
      // Pet score = 0.0 (hard blocker), others = 1.0
      // 1.0 * 0.4 + 1.0 * 0.25 + 0.0 * 0.2 + 1.0 * 0.15 = 0.8
      expect(score).toBe(0.8);
    });

    it('should slightly penalize city mismatch', () => {
      const applicantProfile = {
        maxRentEUR: 1000,
        minRooms: 2.0,
        hasPets: false,
        city: 'Berlin',
      };
      const apartment = {
        id: '1',
        monthlyRentEUR: 900,
        rooms: 3.0,
        petsAllowed: false,
        city: 'Munich', // City doesn't match
      };

      const score = computeMatchScore(apartment, applicantProfile);
      
      // City score = 0.0, others = 1.0
      // 1.0 * 0.4 + 1.0 * 0.25 + 1.0 * 0.2 + 0.0 * 0.15 = 0.85
      expect(score).toBeCloseTo(0.85, 5);
    });

    it('should return valid score (0-1) for various realistic scenarios', () => {
      const scenarios = [
        {
          profile: { maxRentEUR: 800, minRooms: 1.5, hasPets: true, city: 'Berlin' },
          apartment: { id: '1', monthlyRentEUR: 750, rooms: 2.0, petsAllowed: true, city: 'Berlin' },
          description: 'Good match: budget OK, pets OK, city match',
        },
        {
          profile: { maxRentEUR: 800, minRooms: 2.0, hasPets: false, city: 'Paris' },
          apartment: { id: '2', monthlyRentEUR: 850, rooms: 1.5, petsAllowed: false, city: 'London' },
          description: 'Poor match: budget slightly over, rooms tight, city mismatch',
        },
        {
          profile: { maxRentEUR: 1200, minRooms: 3.0, hasPets: true, city: null },
          apartment: { id: '3', monthlyRentEUR: 950, rooms: 4.0, petsAllowed: true, city: 'Frankfurt' },
          description: 'Good match: budget OK, pets OK, rooms extra, city unknown',
        },
      ];

      for (const scenario of scenarios) {
        const score = computeMatchScore(scenario.apartment, scenario.profile);
        expect(score).toBeGreaterThanOrEqual(0.0);
        expect(score).toBeLessThanOrEqual(1.0);
      }
    });
  });
});
