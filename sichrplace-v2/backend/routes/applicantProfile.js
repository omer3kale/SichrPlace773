const express = require('express');
const { sql, getPool } = require('../db.js');
const { authenticateToken } = require('../middleware/authMiddleware.js');

const router = express.Router();

/**
 * @typedef {import('express').Request & { user?: { userId: string, role?: string } }} AuthenticatedRequest
 */

/**
 * @typedef {Object} ApplicantProfileRow
 * @property {string} id - GUID, primary key
 * @property {string} user_id - GUID, foreign key to Users
 * @property {string} first_name - First name (NVARCHAR(100))
 * @property {string} last_name - Last name (NVARCHAR(100))
 * @property {string} email - Email address (NVARCHAR(255))
 * @property {string} [phone] - Phone number, nullable
 * @property {string} [city] - City preference, nullable
 * @property {string} [occupation] - Job title/occupation, nullable
 * @property {string} [employment_status] - Employment status ('student', 'working', 'self_employed', 'unemployed', 'retired'), nullable
 * @property {number} [net_income_eur] - Monthly net income in EUR, nullable
 * @property {number} [max_rent_eur] - Maximum monthly rent budget in EUR, nullable
 * @property {number} [min_rooms] - Minimum number of rooms (e.g., 1.0, 1.5, 2.0), nullable (DECIMAL(3,1))
 * @property {string} [preferred_move_in] - Preferred move-in date (ISO date), nullable
 * @property {string} [earliest_move_in] - Earliest acceptable move-in date (ISO date), nullable
 * @property {number} has_pets - 0 or 1, default 0 (BIT)
 * @property {number} smokes - 0 or 1, default 0 (BIT)
 * @property {number} allows_sharing - 0 or 1, default 0 (BIT)
 * @property {number} is_student - 0 or 1, default 0 (BIT)
 * @property {string} [notes] - Free-form notes up to 1000 chars, nullable
 * @property {string} created_at - ISO timestamp, set by SQL DEFAULT
 * @property {string} [updated_at] - ISO timestamp, nullable
 *
 * Note: This typedef reflects the snake_case field names from APPLICANT-PROFILES-SCHEMA.sql
 */

/**
 * @typedef {Object} ApplicantProfileDTO
 * @property {string} [firstName] - First name
 * @property {string} [lastName] - Last name
 * @property {string} [email] - Email address
 * @property {string} [phone] - Phone number
 * @property {string} [city] - City preference
 * @property {string} [occupation] - Job title/occupation
 * @property {string} [employmentStatus] - Employment status
 * @property {number} [netIncomeEUR] - Monthly net income in EUR
 * @property {number} [maxRentEUR] - Maximum monthly rent budget in EUR
 * @property {number} [minRooms] - Minimum number of rooms
 * @property {string} [preferredMoveIn] - Preferred move-in date
 * @property {string} [earliestMoveIn] - Earliest acceptable move-in date
 * @property {boolean} [hasPets] - Whether applicant has pets (0/1 coerced to boolean)
 * @property {boolean} [smokes] - Whether applicant smokes (0/1 coerced to boolean)
 * @property {boolean} [allowsSharing] - Whether applicant allows sharing (0/1 coerced to boolean)
 * @property {boolean} [isStudent] - Whether applicant is a student (0/1 coerced to boolean)
 * @property {string} [notes] - Free-form notes
 *
 * Note: This is the client-facing shape with camelCase field names, created_at and updated_at excluded
 */

// ============================================
// Validation Helpers
// ============================================

const VALID_EMPLOYMENT_STATUS = ['student', 'working', 'self_employed', 'unemployed', 'retired'];


/**
 * Convert boolean/bit value to SQL BIT (0 or 1)
 */
function toBit(value) {
  if (value === null || value === undefined) return 0;
  if (typeof value === 'boolean') return value ? 1 : 0;
  if (typeof value === 'number') return value ? 1 : 0;
  if (typeof value === 'string') return value.toLowerCase() === 'true' ? 1 : 0;
  return 0;
}

/**
 * Convert ApplicantProfileRow to ApplicantProfileDTO
 * Transforms snake_case SQL fields to camelCase and excludes internal fields
 */
function toApplicantProfileDTO(row) {
  if (!row) return {};
  return {
    firstName: row.first_name,
    lastName: row.last_name,
    email: row.email,
    phone: row.phone,
    city: row.city,
    occupation: row.occupation,
    employmentStatus: row.employment_status,
    netIncomeEUR: row.net_income_eur,
    maxRentEUR: row.max_rent_eur,
    minRooms: row.min_rooms,
    preferredMoveIn: row.preferred_move_in,
    earliestMoveIn: row.earliest_move_in,
    hasPets: row.has_pets ? true : false,
    smokes: row.smokes ? true : false,
    allowsSharing: row.allows_sharing ? true : false,
    isStudent: row.is_student ? true : false,
    notes: row.notes,
  };
}



/**
 * Validate profile input against APPLICANT-PROFILES-SCHEMA.sql constraints
 */
function validateProfileInput(input) {
  const errors = [];

  if (input.employment_status !== null && input.employment_status !== undefined) {
    if (!VALID_EMPLOYMENT_STATUS.includes(input.employment_status)) {
      errors.push(`employment_status must be one of: ${VALID_EMPLOYMENT_STATUS.join(', ')}`);
    }
  }

  if (input.phone !== null && input.phone !== undefined) {
    if (typeof input.phone !== 'string' || input.phone.length > 50) {
      errors.push('phone must be a string (max 50 chars)');
    }
  }

  if (input.city !== null && input.city !== undefined) {
    if (typeof input.city !== 'string' || input.city.length > 100) {
      errors.push('city must be a string (max 100 chars)');
    }
  }

  if (input.occupation !== null && input.occupation !== undefined) {
    if (typeof input.occupation !== 'string' || input.occupation.length > 100) {
      errors.push('occupation must be a string (max 100 chars)');
    }
  }

  if (input.max_rent_eur !== null && input.max_rent_eur !== undefined) {
    const rent = Number(input.max_rent_eur);
    if (Number.isNaN(rent) || rent < 0 || rent > 100000) {
      errors.push('max_rent_eur must be a positive number (max 100000)');
    }
  }

  if (input.min_rooms !== null && input.min_rooms !== undefined) {
    const rooms = Number(input.min_rooms);
    if (Number.isNaN(rooms) || rooms < 0 || rooms > 100) {
      errors.push('min_rooms must be a positive number (max 100)');
    }
  }

  if (input.notes !== null && input.notes !== undefined) {
    if (typeof input.notes !== 'string' || input.notes.length > 1000) {
      errors.push('notes must be a string (max 1000 chars)');
    }
  }

  return errors;
}

// ============================================
// GET /api/applicant/profile
// ============================================
/**
 * Get current user's applicant profile
 * 
 * Protected route (requires authentication).
 * 
 * Responses:
 *   - 200: Profile retrieved (may have null fields if new profile)
 *   - 401: Unauthorized
 *   - 500: Server error
 */
router.get('/profile', authenticateToken, async (req, res) => {
  try {
    const userId = req.user.userId;

    const pool = await getPool();

    const result = await pool
      .request()
      .input('userId', sql.UniqueIdentifier, userId)
      .query(
        `SELECT 
          id, user_id, first_name, last_name, email, phone, city, occupation, employment_status,
          net_income_eur, max_rent_eur, min_rooms, preferred_move_in, earliest_move_in,
          has_pets, smokes, allows_sharing, is_student, notes,
          created_at, updated_at
         FROM [ApplicantProfiles]
         WHERE user_id = @userId`
      );

    let profile = {};
    if (result.recordset.length > 0) {
      profile = toApplicantProfileDTO(result.recordset[0]);
    }

    return res.status(200).json({ profile });
  } catch (error) {
    console.error('Failed to fetch applicant profile:', error.message);
    return res.status(500).json({
      error: 'Failed to fetch profile',
      details: error.message,
    });
  }
});

// ============================================
// PUT /api/applicant/profile
// ============================================
/**
 * Create or update current user's applicant profile
 * 
 * Protected route (requires authentication).
 * 
 * Request body: profile fields (all optional)
 * 
 * Responses:
 *   - 200: Profile saved successfully
 *   - 400: Validation error
 *   - 401: Unauthorized
 *   - 500: Server error
 */
router.put('/profile', authenticateToken, async (req, res) => {
  try {
    const userId = req.user.userId;
    const input = req.body;

    // ============================================
    // Validation
    // ============================================

    const validationErrors = validateProfileInput(input);
    if (validationErrors.length > 0) {
      return res.status(400).json({
        error: 'Validation error',
        details: validationErrors,
      });
    }

    // Normalize data according to APPLICANT-PROFILES-SCHEMA.sql
    const normalizedProfile = {
      first_name: input.first_name ?? null,
      last_name: input.last_name ?? null,
      email: input.email ?? null,
      phone: input.phone ?? null,
      city: input.city ?? null,
      occupation: input.occupation ?? null,
      employment_status: input.employment_status ?? null,
      net_income_eur: input.net_income_eur ? Number(input.net_income_eur) : null,
      max_rent_eur: input.max_rent_eur ? Number(input.max_rent_eur) : null,
      min_rooms: input.min_rooms ? Number(input.min_rooms) : null,
      preferred_move_in: input.preferred_move_in ?? null,
      earliest_move_in: input.earliest_move_in ?? null,
      has_pets: toBit(input.has_pets),
      smokes: toBit(input.smokes),
      allows_sharing: toBit(input.allows_sharing),
      is_student: toBit(input.is_student),
      notes: input.notes ?? null,
    };

    // ============================================
    // Upsert Profile
    // ============================================

    const pool = await getPool();

    // Check if profile exists
    const checkResult = await pool
      .request()
      .input('userId', sql.UniqueIdentifier, userId)
      .query(`SELECT user_id FROM [ApplicantProfiles] WHERE user_id = @userId`);

    const profileExists = checkResult.recordset.length > 0;

    if (profileExists) {
      // UPDATE
      await pool
        .request()
        .input('userId', sql.UniqueIdentifier, userId)
        .input('firstName', sql.NVarChar(100), normalizedProfile.first_name)
        .input('lastName', sql.NVarChar(100), normalizedProfile.last_name)
        .input('email', sql.NVarChar(255), normalizedProfile.email)
        .input('phone', sql.NVarChar(50), normalizedProfile.phone)
        .input('city', sql.NVarChar(100), normalizedProfile.city)
        .input('occupation', sql.NVarChar(100), normalizedProfile.occupation)
        .input('employmentStatus', sql.NVarChar(50), normalizedProfile.employment_status)
        .input('netIncomeEUR', sql.Int, normalizedProfile.net_income_eur)
        .input('maxRentEUR', sql.Int, normalizedProfile.max_rent_eur)
        .input('minRooms', sql.Decimal(3, 1), normalizedProfile.min_rooms)
        .input('preferredMoveIn', sql.Date, normalizedProfile.preferred_move_in)
        .input('earliestMoveIn', sql.Date, normalizedProfile.earliest_move_in)
        .input('hasPets', sql.Bit, normalizedProfile.has_pets)
        .input('smokes', sql.Bit, normalizedProfile.smokes)
        .input('allowsSharing', sql.Bit, normalizedProfile.allows_sharing)
        .input('isStudent', sql.Bit, normalizedProfile.is_student)
        .input('notes', sql.NVarChar(1000), normalizedProfile.notes)
        .query(
          `UPDATE [ApplicantProfiles]
           SET first_name = @firstName,
               last_name = @lastName,
               email = @email,
               phone = @phone,
               city = @city,
               occupation = @occupation,
               employment_status = @employmentStatus,
               net_income_eur = @netIncomeEUR,
               max_rent_eur = @maxRentEUR,
               min_rooms = @minRooms,
               preferred_move_in = @preferredMoveIn,
               earliest_move_in = @earliestMoveIn,
               has_pets = @hasPets,
               smokes = @smokes,
               allows_sharing = @allowsSharing,
               is_student = @isStudent,
               notes = @notes,
               updated_at = SYSUTCDATETIME()
           WHERE user_id = @userId`
        );
    } else {
      // INSERT
      await pool
        .request()
        .input('userId', sql.UniqueIdentifier, userId)
        .input('firstName', sql.NVarChar(100), normalizedProfile.first_name)
        .input('lastName', sql.NVarChar(100), normalizedProfile.last_name)
        .input('email', sql.NVarChar(255), normalizedProfile.email)
        .input('phone', sql.NVarChar(50), normalizedProfile.phone)
        .input('city', sql.NVarChar(100), normalizedProfile.city)
        .input('occupation', sql.NVarChar(100), normalizedProfile.occupation)
        .input('employmentStatus', sql.NVarChar(50), normalizedProfile.employment_status)
        .input('netIncomeEUR', sql.Int, normalizedProfile.net_income_eur)
        .input('maxRentEUR', sql.Int, normalizedProfile.max_rent_eur)
        .input('minRooms', sql.Decimal(3, 1), normalizedProfile.min_rooms)
        .input('preferredMoveIn', sql.Date, normalizedProfile.preferred_move_in)
        .input('earliestMoveIn', sql.Date, normalizedProfile.earliest_move_in)
        .input('hasPets', sql.Bit, normalizedProfile.has_pets)
        .input('smokes', sql.Bit, normalizedProfile.smokes)
        .input('allowsSharing', sql.Bit, normalizedProfile.allows_sharing)
        .input('isStudent', sql.Bit, normalizedProfile.is_student)
        .input('notes', sql.NVarChar(1000), normalizedProfile.notes)
        .query(
          `INSERT INTO [ApplicantProfiles]
            (user_id, first_name, last_name, email, phone, city, occupation, employment_status,
             net_income_eur, max_rent_eur, min_rooms, preferred_move_in, earliest_move_in,
             has_pets, smokes, allows_sharing, is_student, notes)
           VALUES
            (@userId, @firstName, @lastName, @email, @phone, @city, @occupation, @employmentStatus,
             @netIncomeEUR, @maxRentEUR, @minRooms, @preferredMoveIn, @earliestMoveIn,
             @hasPets, @smokes, @allowsSharing, @isStudent, @notes)`
        );
    }

    console.log(`Applicant profile saved for user ${userId}`);

    // Convert normalized profile to DTO for client response
    const profileDTO = {
      firstName: normalizedProfile.first_name,
      lastName: normalizedProfile.last_name,
      email: normalizedProfile.email,
      phone: normalizedProfile.phone,
      city: normalizedProfile.city,
      occupation: normalizedProfile.occupation,
      employmentStatus: normalizedProfile.employment_status,
      netIncomeEUR: normalizedProfile.net_income_eur,
      maxRentEUR: normalizedProfile.max_rent_eur,
      minRooms: normalizedProfile.min_rooms,
      preferredMoveIn: normalizedProfile.preferred_move_in,
      earliestMoveIn: normalizedProfile.earliest_move_in,
      hasPets: normalizedProfile.has_pets ? true : false,
      smokes: normalizedProfile.smokes ? true : false,
      allowsSharing: normalizedProfile.allows_sharing ? true : false,
      isStudent: normalizedProfile.is_student ? true : false,
      notes: normalizedProfile.notes,
    };

    return res.status(200).json({
      message: 'Profile saved',
      profile: profileDTO,
    });
  } catch (error) {
    console.error('Failed to save applicant profile:', error.message);
    return res.status(500).json({
      error: 'Failed to save profile',
      details: error.message,
    });
  }
});

// ============================================
// GET /api/applicant/profile/public/:userId
// ============================================
/**
 * Get limited public view of an applicant's profile
 * 
 * Public route (no authentication required).
 * Returns only non-sensitive fields: gender, age, occupation, lifestyle_tags, personality_text (truncated),
 * speaks_languages
 * 
 * Responses:
 *   - 200: Public profile data
 *   - 404: User or profile not found
 *   - 500: Server error
 */
router.get('/profile/public/:userId', async (req, res) => {
  try {
    const { userId } = req.params;

    // Basic GUID validation
    const guidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
    if (!guidRegex.test(userId)) {
      return res.status(404).json({
        error: 'User not found',
      });
    }

    const pool = await getPool();

    // Check if user exists
    const userResult = await pool
      .request()
      .input('userId', sql.UniqueIdentifier, userId)
      .query(`SELECT id FROM [Users] WHERE id = @userId`);

    if (userResult.recordset.length === 0) {
      return res.status(404).json({
        error: 'User not found',
      });
    }

    // Get profile - return limited public fields
    const profileResult = await pool
      .request()
      .input('userId', sql.UniqueIdentifier, userId)
      .query(
        `SELECT 
          first_name, last_name, occupation, city, notes
         FROM [ApplicantProfiles]
         WHERE user_id = @userId`
      );

    if (profileResult.recordset.length === 0) {
      return res.status(200).json({
        firstName: null,
        lastName: null,
        occupation: null,
        city: null,
        notes: null,
      });
    }

    const profile = profileResult.recordset[0];

    // Truncate notes to 200 chars for public view
    const notesShort = profile.notes
      ? profile.notes.substring(0, 200)
      : null;

    return res.status(200).json({
      firstName: profile.first_name,
      lastName: profile.last_name,
      occupation: profile.occupation,
      city: profile.city,
      notes: notesShort,
    });
  } catch (error) {
    console.error('Failed to fetch public applicant profile:', error.message);
    return res.status(500).json({
      error: 'Failed to fetch profile',
      details: error.message,
    });
  }
});

module.exports = router;

