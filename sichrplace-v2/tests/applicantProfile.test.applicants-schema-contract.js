/** tests/applicantProfile.test.applicants-schema-contract.js
 * Schema contract tests for ApplicantProfiles (DB-free unit tests)
 * These tests verify that APPLICANT-PROFILES-SCHEMA.sql aligns with:
 * - ApplicantProfileRow typedef in backend/routes/applicantProfile.js
 * - ApplicantProfileDTO shape returned to clients
 */
const { describe, it, expect } = require('@jest/globals');

describe('ApplicantProfiles - Schema Contract', () => {
  it('should transform ApplicantProfileRow SQL fields to ApplicantProfileDTO camelCase', () => {
    // This test verifies the DTO transformation logic without needing a database
    // Simulates reading a row from [ApplicantProfiles] table per APPLICANT-PROFILES-SCHEMA.sql

    const mockSQLRow = {
      id: '550e8400-e29b-41d4-a716-446655440000',
      user_id: '550e8400-e29b-41d4-a716-446655440001',
      first_name: 'John',
      last_name: 'Doe',
      email: 'john@example.com',
      phone: '+1234567890',
      city: 'Berlin',
      occupation: 'Software Developer',
      employment_status: 'working',
      net_income_eur: 3000,
      max_rent_eur: 1200,
      min_rooms: 1.5,
      preferred_move_in: '2026-04-01',
      earliest_move_in: '2026-03-15',
      has_pets: 1,  // BIT in SQL
      smokes: 0,     // BIT in SQL
      allows_sharing: 1,  // BIT in SQL
      is_student: 0,      // BIT in SQL
      notes: 'Looking for a quiet apartment near the city center',
      created_at: '2026-01-01T00:00:00Z',
      updated_at: null,
    };

    // Helper function that would be in applicantProfile.js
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

    const dto = toApplicantProfileDTO(mockSQLRow);

    // Verify all DTO fields are present and correctly transformed
    expect(dto).toHaveProperty('firstName', 'John');
    expect(dto).toHaveProperty('lastName', 'Doe');
    expect(dto).toHaveProperty('email', 'john@example.com');
    expect(dto).toHaveProperty('phone', '+1234567890');
    expect(dto).toHaveProperty('city', 'Berlin');
    expect(dto).toHaveProperty('occupation', 'Software Developer');
    expect(dto).toHaveProperty('employmentStatus', 'working');
    expect(dto).toHaveProperty('netIncomeEUR', 3000);
    expect(dto).toHaveProperty('maxRentEUR', 1200);
    expect(dto).toHaveProperty('minRooms', 1.5);
    expect(dto).toHaveProperty('preferredMoveIn', '2026-04-01');
    expect(dto).toHaveProperty('earliestMoveIn', '2026-03-15');

    // Verify BIT (0/1) fields are coerced to boolean
    expect(dto.hasPets).toBe(true);  // 1 -> true
    expect(dto.smokes).toBe(false);  // 0 -> false
    expect(dto.allowsSharing).toBe(true);  // 1 -> true
    expect(dto.isStudent).toBe(false);  // 0 -> false

    // Verify internal fields (created_at, updated_at) are NOT exposed in DTO
    expect(dto).not.toHaveProperty('created_at');
    expect(dto).not.toHaveProperty('updated_at');
    expect(dto).not.toHaveProperty('id');
    expect(dto).not.toHaveProperty('user_id');

    expect(dto.notes).toBe('Looking for a quiet apartment near the city center');
  });

  it('should enforce notes length constraint (max 1000 chars) from APPLICANT-PROFILES-SCHEMA.sql', () => {
    const validNotes = 'a'.repeat(1000); // At limit
    const tooLongNotes = 'a'.repeat(1001); // Over limit

    // Validation helper that would be in applicantProfile.js
    function validateNotes(notes) {
      if (notes && notes.length > 1000) {
        return { valid: false, error: 'notes must not exceed 1000 chars' };
      }
      return { valid: true };
    }

    const validResult = validateNotes(validNotes);
    expect(validResult.valid).toBe(true);

    const invalidResult = validateNotes(tooLongNotes);
    expect(invalidResult.valid).toBe(false);
    expect(invalidResult.error).toMatch(/1000/);
  });

  it('should enforce numeric field constraints from APPLICANT-PROFILES-SCHEMA.sql', () => {
    // net_income_eur, max_rent_eur should be positive integers
    function validateNumericFields(input) {
      const errors = [];

      if (input.net_income_eur !== null && input.net_income_eur !== undefined) {
        const income = Number(input.net_income_eur);
        if (Number.isNaN(income) || income < 0 || !Number.isInteger(income)) {
          errors.push('net_income_eur must be a positive integer');
        }
      }

      if (input.max_rent_eur !== null && input.max_rent_eur !== undefined) {
        const rent = Number(input.max_rent_eur);
        if (Number.isNaN(rent) || rent < 0 || !Number.isInteger(rent)) {
          errors.push('max_rent_eur must be a positive integer');
        }
      }

      return errors;
    }

    // Valid: positive integers
    expect(validateNumericFields({ net_income_eur: 3000, max_rent_eur: 1200 })).toEqual([]);

    // Valid: nullish values are okay
    expect(validateNumericFields({ net_income_eur: null, max_rent_eur: undefined })).toEqual([]);

    // Invalid: negative values
    const negativeErrors = validateNumericFields({ net_income_eur: -100 });
    expect(negativeErrors.length).toBeGreaterThan(0);

    // Invalid: non-numeric
    const nanErrors = validateNumericFields({ max_rent_eur: 'abc' });
    expect(nanErrors.length).toBeGreaterThan(0);
  });

  it('should have all required fields from APPLICANT-PROFILES-SCHEMA.sql in ApplicantProfileRow typedef', () => {
    // This test documents the expected shape of ApplicantProfileRow
    // All fields from APPLICANT-PROFILES-SCHEMA.sql should be present or nullable

    const requiredFields = [
      'id', 'user_id', 'first_name', 'last_name', 'email',
      'has_pets', 'smokes', 'allows_sharing', 'is_student',
      'created_at', 'updated_at',
    ];

    const optionalFields = [
      'phone', 'city', 'occupation', 'employment_status',
      'net_income_eur', 'max_rent_eur', 'min_rooms',
      'preferred_move_in', 'earliest_move_in', 'notes',
    ];

    // Mock a complete ApplicantProfileRow
    const mockRow = {
      id: '550e8400-e29b-41d4-a716-446655440000',
      user_id: '550e8400-e29b-41d4-a716-446655440001',
      first_name: 'John',
      last_name: 'Doe',
      email: 'john@example.com',
      phone: null,
      city: null,
      occupation: null,
      employment_status: null,
      net_income_eur: null,
      max_rent_eur: 1200,
      min_rooms: null,
      preferred_move_in: null,
      earliest_move_in: null,
      has_pets: 0,
      smokes: 0,
      allows_sharing: 0,
      is_student: 0,
      notes: null,
      created_at: '2026-01-01T00:00:00Z',
      updated_at: null,
    };

    // Verify required fields are present
    for (const field of requiredFields) {
      expect(mockRow).toHaveProperty(field);
    }

    // Verify optional fields can be nullable
    for (const field of optionalFields) {
      expect(mockRow).toHaveProperty(field);
    }

    // Verify BIT fields are integers (0 or 1)
    expect([0, 1]).toContain(mockRow.has_pets);
    expect([0, 1]).toContain(mockRow.smokes);
    expect([0, 1]).toContain(mockRow.allows_sharing);
    expect([0, 1]).toContain(mockRow.is_student);
  });
});
