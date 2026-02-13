const express = require('express');
const { sql, getPool } = require('../db.js');
const { authenticateToken } = require('../middleware/authMiddleware.js');

const router = express.Router();

/**
 * @typedef {Object} MatchingApplicantProfile
 * @property {string | null} maxRentEUR - Maximum monthly rent budget (EUR) - per APPLICANT-PROFILES-SCHEMA.sql
 * @property {number | null} minRooms - Minimum number of rooms
 * @property {string | null} preferredMoveIn - Preferred move-in date (ISO format)
 * @property {string | null} earliestMoveIn - Earliest possible move-in date (ISO format)
 * @property {boolean} hasPets - Pet ownership flag (BIT converted to boolean)
 * @property {boolean} smokes - Smoking flag (BIT converted to boolean)
 * @property {boolean} allowsSharing - Open to flatsharing flag (BIT converted to boolean)
 * @property {boolean} isStudent - Student status flag (BIT converted to boolean)
 * @property {string | null} city - City preference, nullable
 * @property {string | null} firstName - First name from APPLICANT-PROFILES-SCHEMA.sql
 * @property {string | null} lastName - Last name
 */

/**
 * @typedef {Object} MatchingApartment
 * @property {string} id - GUID primary key
 * @property {string} title - Apartment title
 * @property {string} city - City name
 * @property {number} monthlyRentEUR - Monthly rent in EUR (per APARTMENTS-SCHEMA.sql)
 * @property {number | null} rooms - Number of rooms
 * @property {string | null} moveInDate - Move-in date (ISO format)
 * @property {boolean} petsAllowed - Pet policy flag (BIT converted to boolean)
 */

// ============================================
// DTO Transformation
// ============================================

/**
 * Helper: Convert SQL row fields (snake_case with BIT integers) to camelCase DTO (with boolean BIT fields)
 * Used to transform ApplicantProfiles SQL rows for matching logic
 */
function toMatchingApplicantProfileDTO(sqlRow) {
  if (!sqlRow) return {};
  return {
    maxRentEUR: sqlRow.max_rent_eur,
    minRooms: sqlRow.min_rooms,
    preferredMoveIn: sqlRow.preferred_move_in,
    earliestMoveIn: sqlRow.earliest_move_in,
    hasPets: sqlRow.has_pets ? true : false,
    smokes: sqlRow.smokes ? true : false,
    allowsSharing: sqlRow.allows_sharing ? true : false,
    isStudent: sqlRow.is_student ? true : false,
    city: sqlRow.city,
    firstName: sqlRow.first_name,
    lastName: sqlRow.last_name,
  };
}

/**
 * Helper: Convert Apartments SQL row (snake_case with BIT integers) to camelCase DTO for matching
 */
function toMatchingApartmentDTO(sqlRow) {
  if (!sqlRow) return {};
  return {
    id: sqlRow.id,
    title: sqlRow.title,
    city: sqlRow.city,
    monthlyRentEUR: sqlRow.monthly_rent_eur,
    rooms: sqlRow.rooms,
    moveInDate: sqlRow.move_in_date,
    petsAllowed: sqlRow.pets_allowed ? true : false,
  };
}

// ============================================
// Scoring Functions
// ============================================

/**
 * Compute budget fit score for an applicant's maximum rent vs apartment monthly rent
 * 
 * Scoring strategy:
 * - maxRentEUR = null → 0.5 (neutral, no budget preference)
 * - apartmentRent <= maxRentEUR → 1.0 (perfect fit)
 * - apartmentRent <= maxRentEUR + 10% → 0.8 (slightly over, acceptable)
 * - apartmentRent <= maxRentEUR + 20% → 0.5 (moderately over, risky)
 * - apartmentRent > maxRentEUR + 20% → 0.0 (way over budget)
 * 
 * @param {MatchingApplicantProfile} profile - Applicant profile with maxRentEUR
 * @param {number} apartmentRent - Monthly rent of apartment in EUR
 * @returns {number} Score from 0.0 to 1.0
 */
function computeBudgetScore(profile, apartmentRent) {
  if (profile.maxRentEUR === null || profile.maxRentEUR === undefined) {
    return 0.5; // No budget preference = neutral
  }

  const maxBudget = Number(profile.maxRentEUR);
  const rent = Number(apartmentRent);

  if (rent <= maxBudget) {
    return 1.0; // Perfect: apartment is within budget
  }

  const overage = ((rent - maxBudget) / maxBudget) * 100;

  if (overage <= 10) {
    return 0.8; // Slightly over (+10%), still acceptable
  }

  if (overage <= 20) {
    return 0.5; // Moderately over (+20%), risky but possible
  }

  return 0.0; // Way over budget, unlikely to work
}

/**
 * Compute room count score: does apartment have enough rooms for applicant's minimum?
 * 
 * Scoring:
 * - minRooms = null → 1.0 (no room preference)
 * - rooms >= minRooms → 1.0 (meets requirement)
 * - rooms = minRooms - 0.5 → 0.5 (slightly short)
 * - rooms < minRooms - 0.5 → 0.0 (significantly too small)
 * 
 * @param {MatchingApplicantProfile} profile
 * @param {number | null} apartmentRooms
 * @returns {number} Score from 0.0 to 1.0
 */
function computeRoomsScore(profile, apartmentRooms) {
  if (profile.minRooms === null || profile.minRooms === undefined) {
    return 1.0; // No room preference
  }

  if (apartmentRooms === null || apartmentRooms === undefined) {
    return 0.5; // Unknown apartment size
  }

  const minRequired = Number(profile.minRooms);
  const available = Number(apartmentRooms);

  if (available >= minRequired) {
    return 1.0; // Meets requirement
  }

  if (available >= minRequired - 0.5) {
    return 0.5; // Slightly short (e.g., 1.5 vs 2 rooms required)
  }

  return 0.0; // Significantly too small
}

/**
 * Compute pet compatibility score: does apartment allow pets if applicant has them?
 * 
 * Scoring:
 * - Applicant has no pets → 1.0 (pet policy doesn't matter)
 * - Applicant has pets + apartment allows → 1.0 (perfect match)
 * - Applicant has pets + apartment doesn't allow → 0.0 (hard blocker)
 * 
 * @param {MatchingApplicantProfile} profile
 * @param {MatchingApartment} apartment
 * @returns {number} Score from 0.0 to 1.0
 */
function computePetScore(profile, apartment) {
  if (!profile.hasPets) {
    return 1.0; // Applicant has no pets, so pet policy is irrelevant
  }

  return apartment.petsAllowed ? 1.0 : 0.0; // Hard requirement if applicant has pets
}

/**
 * Compute city match score: exact match is best
 * 
 * @param {MatchingApplicantProfile} profile
 * @param {MatchingApartment} apartment
 * @returns {number} Score from 0.0 to 1.0
 */
function computeCityScore(profile, apartment) {
  if (!profile.city || !apartment.city) {
    return 0.5; // Missing city data
  }

  return profile.city.toLowerCase() === apartment.city.toLowerCase() ? 1.0 : 0.0;
}

/**
 * Compute total matching score for an apartment against an applicant
 * 
 * Weighted average:
 * - Budget (40%): Critical for affordability
 * - Rooms (25%): Important for livability
 * - Pet policy (20%): Hard blocker if needed
 * - City (15%): Nice-to-have location match
 * 
 * @param {MatchingApartment} apartment
 * @param {MatchingApplicantProfile} applicantProfile
 * @returns {number} Total score from 0.0 to 1.0
 */
function computeMatchScore(apartment, applicantProfile) {
  const budgetScore = computeBudgetScore(applicantProfile, apartment.monthlyRentEUR);
  const roomsScore = computeRoomsScore(applicantProfile, apartment.rooms);
  const petScore = computePetScore(applicantProfile, apartment);
  const cityScore = computeCityScore(applicantProfile, apartment);

  // Weighted average: 40% budget + 25% rooms + 20% pets + 15% city
  const totalScore = budgetScore * 0.4 + roomsScore * 0.25 + petScore * 0.2 + cityScore * 0.15;

  return totalScore;
}

// ============================================
// GET /api/matching/recommendations
// ============================================
/**
 * Get smart matching recommendations for current user
 * 
 * Protected route (requires authentication).
 * 
 * Query params:
 *   - limit: optional, default 10, max 50
 * 
 * Responses:
 *   - 200: List of recommended apartments with scores
 *   - 400: Profile incomplete
 *   - 401: Unauthorized
 *   - 500: Server error
 */
router.get('/matching/recommendations', authenticateToken, async (req, res) => {
  try {
    const userId = req.user.userId;
    let limit = parseInt(req.query.limit, 10) || 10;

    if (limit < 1) limit = 1;
    if (limit > 50) limit = 50;

    const pool = await getPool();

    // ============================================
    // 1. Load applicant profile from APPLICANT-PROFILES-SCHEMA.sql
    // ============================================

    const profileResult = await pool
      .request()
      .input('userId', sql.UniqueIdentifier, userId)
      .query(
        `SELECT 
          user_id, first_name, last_name, city, max_rent_eur, min_rooms, preferred_move_in,
          earliest_move_in, has_pets, smokes, allows_sharing, is_student
         FROM [ApplicantProfiles]
         WHERE user_id = @userId`
      );

    if (profileResult.recordset.length === 0) {
      return res.status(400).json({
        error: 'Profile incomplete',
        details: 'Please complete your applicant profile first.',
      });
    }

    const applicantProfile = toMatchingApplicantProfileDTO(profileResult.recordset[0]);

    // ============================================
    // 2. Query available apartments (only fields needed for matching)
    // ============================================

    const apartmentsResult = await pool
      .request()
      .query(
        `SELECT 
          id, title, city, 
          monthly_rent_eur, rooms, move_in_date, pets_allowed
         FROM [Apartments]
         WHERE status = 'available' AND is_active = 1
         ORDER BY id`
      );

    const apartments = (apartmentsResult.recordset || []).map(toMatchingApartmentDTO);

    // ============================================
    // 3. Score and rank apartments
    // ============================================

    const scoredApartments = apartments.map(apt => {
      const score = computeMatchScore(apt, applicantProfile);
      return {
        apartment: apt,
        score: score,
      };
    });

    scoredApartments.sort((a, b) => b.score - a.score);

    const topApartments = scoredApartments.slice(0, limit);

    // ============================================
    // 4. Format response - return camelCase apartment and score together
    // ============================================

    const results = topApartments.map(item => ({
      apartment: item.apartment,
      matchScore: item.score,
    }));

    console.log(`Generated ${results.length} recommendations for user ${userId}`);

    return res.status(200).json({
      results: results,
    });
  } catch (error) {
    console.error('Failed to generate matching recommendations:', error.message);
    return res.status(500).json({
      error: 'Failed to generate recommendations',
      details: error.message,
    });
  }
});

module.exports = router;

