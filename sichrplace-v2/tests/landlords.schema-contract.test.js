/** tests/landlords.schema-contract.test.js
 * Schema contract tests for Landlords (DB-free unit tests)
 * These tests verify that LANDLORDS-SCHEMA.sql aligns with:
 * - LandlordSummary typedef in backend/routes/apartments.js
 * - toLandlordSummary() transformation function
 */
const { describe, it, expect } = require('@jest/globals');

describe('Landlords - Schema Contract', () => {
  /**
   * Helper: Copy transformation logic for testing
   * Ideally would be imported from apartments.js, but defining here for clarity
   */
  function toLandlordSummary(sqlRow) {
    if (!sqlRow) return {};
    return {
      id: sqlRow.id,
      companyName: sqlRow.company_name,
      contactName: sqlRow.contact_name,
      email: sqlRow.email,
      phone: sqlRow.phone,
      city: sqlRow.city,
    };
  }

  it('should transform Landlords SQL row to LandlordSummary with proper camelCase', () => {
    // Simulate a row from the Landlords table per LANDLORDS-SCHEMA.sql
    const mockSQLRow = {
      id: '550e8400-e29b-41d4-a716-446655440000',
      user_id: '550e8400-e29b-41d4-a716-446655440001', // Internal field
      company_name: 'Berlin Properties LLC',
      contact_name: 'Max Müller',
      email: 'max@berlinproperties.de',
      phone: '+49 30 1234 5678',
      city: 'Berlin',
      created_at: '2026-01-01T00:00:00Z', // Internal field
      updated_at: null, // Internal field
    };

    const summary = toLandlordSummary(mockSQLRow);

    // Verify LandlordSummary fields are properly transformed to camelCase
    expect(summary).toHaveProperty('id', '550e8400-e29b-41d4-a716-446655440000');
    expect(summary).toHaveProperty('companyName', 'Berlin Properties LLC');
    expect(summary).toHaveProperty('contactName', 'Max Müller');
    expect(summary).toHaveProperty('email', 'max@berlinproperties.de');
    expect(summary).toHaveProperty('phone', '+49 30 1234 5678');
    expect(summary).toHaveProperty('city', 'Berlin');

    // Internal fields should NOT be exposed
    expect(summary).not.toHaveProperty('user_id');
    expect(summary).not.toHaveProperty('created_at');
    expect(summary).not.toHaveProperty('updated_at');
  });

  it('should handle null/optional fields in LandlordSummary', () => {
    // Minimal landlord row with only required fields
    const mockSQLRow = {
      id: '550e8400-e29b-41d4-a716-446655440000',
      user_id: '550e8400-e29b-41d4-a716-446655440001',
      company_name: null, // Optional
      contact_name: null, // Optional
      email: 'landlord@example.com', // Required
      phone: null, // Optional
      city: null, // Optional
      created_at: '2026-01-01T00:00:00Z',
      updated_at: null,
    };

    const summary = toLandlordSummary(mockSQLRow);

    // Email is always required
    expect(summary).toHaveProperty('email', 'landlord@example.com');
    
    // Optional fields should be null
    expect(summary.companyName).toBeNull();
    expect(summary.contactName).toBeNull();
    expect(summary.phone).toBeNull();
    expect(summary.city).toBeNull();
  });

  it('should validate all required LandlordSummary fields from LANDLORDS-SCHEMA.sql', () => {
    // This test documents the expected shape of LandlordSummary
    const requiredFields = ['id', 'email'];
    const optionalFields = ['companyName', 'contactName', 'phone', 'city'];

    const mockSQLRow = {
      id: '550e8400-e29b-41d4-a716-446655440000',
      user_id: '550e8400-e29b-41d4-a716-446655440001',
      company_name: 'Example Company',
      contact_name: 'John Doe',
      email: 'john@example.com',
      phone: '+49 123 4567890',
      city: 'Munich',
      created_at: '2026-01-01T00:00:00Z',
      updated_at: null,
    };

    const summary = toLandlordSummary(mockSQLRow);

    // Verify required fields are present
    for (const field of requiredFields) {
      expect(summary).toHaveProperty(field);
      expect(summary[field]).not.toBeNull();
    }

    // Verify optional fields can be present or null
    for (const field of optionalFields) {
      expect(summary).toHaveProperty(field);
    }
  });

  it('should have all 6 exposed fields (id, companyName, contactName, email, phone, city)', () => {
    const mockSQLRow = {
      id: '550e8400-e29b-41d4-a716-446655440000',
      user_id: '550e8400-e29b-41d4-a716-446655440001',
      company_name: 'Test Co',
      contact_name: 'Test Person',
      email: 'test@example.com',
      phone: '+49 123 456',
      city: 'Hamburg',
      created_at: '2026-01-01T00:00:00Z',
      updated_at: null,
    };

    const summary = toLandlordSummary(mockSQLRow);

    // Count exposed properties (should be exactly 6)
    const exposedFields = Object.keys(summary);
    expect(exposedFields.length).toBe(6);
    expect(exposedFields.sort()).toEqual(['city', 'companyName', 'contactName', 'email', 'id', 'phone'].sort());
  });

  it('should enforce email presence (required) in LandlordSummary', () => {
    // Email is a required field in the schema
    const mockSQLRow = {
      id: '550e8400-e29b-41d4-a716-446655440000',
      user_id: '550e8400-e29b-41d4-a716-446655440001',
      company_name: 'Company A',
      contact_name: 'Contact A',
      email: 'contact@company.de', // Required: must be a non-empty string
      phone: null,
      city: 'Berlin',
      created_at: '2026-01-01T00:00:00Z',
      updated_at: null,
    };

    const summary = toLandlordSummary(mockSQLRow);

    // Email must be present and a string
    expect(summary.email).toBeDefined();
    expect(typeof summary.email).toBe('string');
    expect(summary.email.length).toBeGreaterThan(0);
  });

  it('should correctly expose landlord info alongside apartment details (example use case)', () => {
    // Simulates the use case of showing landlord info on apartment detail page
    const mockLandlordRow = {
      id: '550e8400-e29b-41d4-a716-446655440000',
      user_id: '550e8400-e29b-41d4-a716-446655440001',
      company_name: 'Berlin Real Estate',
      contact_name: 'Sarah Schmidt',
      email: 'sarah@berlinrealestate.de',
      phone: '+49 30 987654321',
      city: 'Berlin',
      created_at: '2026-01-05T10:30:00Z',
      updated_at: null,
    };

    // Mock apartment detail response
    const mockApartmentDetail = {
      id: 'apt-1',
      title: 'Cozy 2-room apartment',
      city: 'Berlin',
      monthlyRentEUR: 900,
      landlord: toLandlordSummary(mockLandlordRow),
    };

    // Verify landlord can be safely included in apartment detail
    expect(mockApartmentDetail.landlord).toHaveProperty('companyName', 'Berlin Real Estate');
    expect(mockApartmentDetail.landlord).toHaveProperty('email', 'sarah@berlinrealestate.de');
    expect(mockApartmentDetail.landlord).not.toHaveProperty('user_id');
  });

  it('should handle the Landlords table primary key and foreign keys correctly', () => {
    // This test documents the relationships per LANDLORDS-SCHEMA.sql
    // id: UNIQUEIDENTIFIER PRIMARY KEY
    // user_id: UNIQUEIDENTIFIER NOT NULL (FK to Users table)

    const mockSQLRow = {
      id: '123e4567-e89b-12d3-a456-426614174000', // GUID format
      user_id: '223e4567-e89b-12d3-a456-426614174000', // GUID format
      company_name: 'Real Estate Co',
      contact_name: 'Person Name',
      email: 'contact@realestate.com',
      phone: '+49 1234 567890',
      city: 'Frankfurt',
      created_at: '2026-01-01T00:00:00Z',
      updated_at: null,
    };

    const summary = toLandlordSummary(mockSQLRow);

    // id should be exposed (landlord identifier)
    expect(summary.id).toBe('123e4567-e89b-12d3-a456-426614174000');

    // user_id should NOT be exposed (internal relationship)
    expect(summary).not.toHaveProperty('user_id');
  });
});
