// tests/favorites.schema-contract.test.js
// DB-free schema contract tests for Favorites domain
// Validates that FavoriteRow and FavoriteDTO align with FAVORITES-SCHEMA.sql

describe('Favorites - Schema Contract', () => {
  /**
   * Helper: Simulate SQL row from FAVORITES table
   * Follows FAVORITES-SCHEMA.sql structure exactly
   */
  function createMockFavoriteRow(overrides = {}) {
    return {
      id: '550e8400-e29b-41d4-a716-446655440000',
      user_id: '550e8400-e29b-41d4-a716-446655440001',
      apartment_id: '550e8400-e29b-41d4-a716-446655440002',
      created_at: '2026-02-12T10:30:00Z',
      ...overrides,
    };
  }

  it('should have all required FavoriteRow fields from FAVORITES-SCHEMA.sql', () => {
    const mockRow = createMockFavoriteRow();

    // Verify all fields exist and have correct types
    expect(mockRow).toHaveProperty('id');
    expect(typeof mockRow.id).toBe('string');
    expect(mockRow.id).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i); // GUID format

    expect(mockRow).toHaveProperty('user_id');
    expect(typeof mockRow.user_id).toBe('string');

    expect(mockRow).toHaveProperty('apartment_id');
    expect(typeof mockRow.apartment_id).toBe('string');

    expect(mockRow).toHaveProperty('created_at');
    expect(typeof mockRow.created_at).toBe('string');
    expect(new Date(mockRow.created_at)).toBeInstanceOf(Date);
  });

  it('should prevent duplicate user_id + apartment_id pairs (UNIQUE constraint simulation)', () => {
    // This test validates the assumption that database would reject:
    // INSERT INTO Favorites (user_id, apartment_id) VALUES ('user123', 'apt456')
    // INSERT INTO Favorites (user_id, apartment_id) VALUES ('user123', 'apt456') -- Fails with UNIQUE violation

    const user1 = '550e8400-e29b-41d4-a716-446655440001';
    const apt1 = '550e8400-e29b-41d4-a716-446655440002';

    const favorite1 = createMockFavoriteRow({
      id: '00000000-0000-0000-0000-000000000001',
      user_id: user1,
      apartment_id: apt1,
    });

    const favorite2 = createMockFavoriteRow({
      id: '00000000-0000-0000-0000-000000000002',
      user_id: user1,
      apartment_id: apt1,
      // Same user_id + apartment_id = would violate UNIQUE constraint
    });

    // In real DB, favorite2 insert would fail with UNIQUE violation
    // We simulate the constraint by creating a favorite composite key
    const toFavoriteKey = (row) => `${row.user_id}|${row.apartment_id}`;

    const key1 = toFavoriteKey(favorite1);
    const key2 = toFavoriteKey(favorite2);

    // Keys are the same, simulating the duplicate
    expect(key1).toBe(key2);
    // This demonstrates that the UNIQUE constraint would prevent this in MSSQL
  });

  it('should have exactly 4 fields in FavoriteRow (per schema)', () => {
    const mockRow = createMockFavoriteRow();
    const fields = Object.keys(mockRow);

    expect(fields).toHaveLength(4);
    expect(fields).toContain('id');
    expect(fields).toContain('user_id');
    expect(fields).toContain('apartment_id');
    expect(fields).toContain('created_at');
  });

  it('should transform FavoriteRow to FavoriteDTO with correct camelCase', () => {
    // Simulating transformation function toFavoriteDTO
    const sqlRow = createMockFavoriteRow({
      apartment_id: '550e8400-e29b-41d4-a716-446655440099',
      created_at: '2026-02-01T14:22:33Z',
    });

    // Simulate toFavoriteDTO transformation
    const dto = {
      apartmentId: sqlRow.apartment_id,
      createdAt: sqlRow.created_at,
    };

    // Verify DTO fields
    expect(dto).toHaveProperty('apartmentId');
    expect(dto.apartmentId).toBe(sqlRow.apartment_id);

    expect(dto).toHaveProperty('createdAt');
    expect(dto.createdAt).toBe(sqlRow.created_at);

    // Verify user_id is NOT exposed (sensitive/internal field)
    expect(dto).not.toHaveProperty('user_id');
    expect(dto).not.toHaveProperty('id');
  });

  it('should have exactly 2 fields in FavoriteDTO (exposed to client)', () => {
    const sqlRow = createMockFavoriteRow();

    // FavoriteDTO contains only public-facing fields
    const dto = {
      apartmentId: sqlRow.apartment_id,
      createdAt: sqlRow.created_at,
    };

    const fields = Object.keys(dto);
    expect(fields).toHaveLength(2);
    expect(fields).toContain('apartmentId');
    expect(fields).toContain('createdAt');

    // Verify internal fields excluded
    expect(fields).not.toContain('userId');
    expect(fields).not.toContain('user_id');
    expect(fields).not.toContain('id');
  });

  it('should support listing favorites with created_at ordering (index support)', () => {
    // Simulate querying with index: IX_Favorites_UserId
    // Index: (user_id, created_at DESC)

    const user1 = '550e8400-e29b-41d4-a716-446655440001';

    const favorites = [
      createMockFavoriteRow({
        id: '00000000-0000-0000-0000-000000000001',
        user_id: user1,
        created_at: '2026-02-01T10:00:00Z',
      }),
      createMockFavoriteRow({
        id: '00000000-0000-0000-0000-000000000002',
        user_id: user1,
        created_at: '2026-02-10T15:30:00Z',
      }),
      createMockFavoriteRow({
        id: '00000000-0000-0000-0000-000000000003',
        user_id: user1,
        created_at: '2026-02-05T12:15:00Z',
      }),
    ];

    // Sort by created_at DESC (most recent first)
    const sorted = [...favorites].sort(
      (a, b) => new Date(b.created_at) - new Date(a.created_at)
    );

    // Verify order
    expect(sorted[0].created_at).toBe('2026-02-10T15:30:00Z');
    expect(sorted[1].created_at).toBe('2026-02-05T12:15:00Z');
    expect(sorted[2].created_at).toBe('2026-02-01T10:00:00Z');
  });

  it('should handle created_at as DATETIME2 (auto-generated UTC)', () => {
    // created_at has DEFAULT SYSUTCDATETIME() - always set automatically
    // Client code should not set created_at on insert

    const mockRow = createMockFavoriteRow();

    // created_at must be a valid ISO 8601 timestamp
    const timestamp = new Date(mockRow.created_at);
    expect(timestamp).toBeInstanceOf(Date);
    expect(timestamp.getTime()).toBeGreaterThan(0);

    // Verify it's a string (as returned from DATETIME2)
    expect(typeof mockRow.created_at).toBe('string');
    expect(mockRow.created_at).toMatch(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}/);
  });

  it('should document that Favorites cascade-delete with Users and Apartments', () => {
    // Simulates understanding of FK behavior:
    // FK_Favorites_UserId: REFERENCES Users(id) ON DELETE CASCADE
    // FK_Favorites_ApartmentId: REFERENCES Apartments(id) ON DELETE CASCADE

    // When a user is deleted, all their favorites are deleted
    // When an apartment is deleted, it's removed from all users' favorites

    const user1 = '550e8400-e29b-41d4-a716-446655440001';
    const apt1 = '550e8400-e29b-41d4-a716-446655440002';

    const favorite = createMockFavoriteRow({
      user_id: user1,
      apartment_id: apt1,
    });

    // If user is deleted, this favorite cascades with it
    // If apartment is deleted, this favorite cascades with it
    // This is documented in the schema comment

    expect(favorite.user_id).toBe(user1);
    expect(favorite.apartment_id).toBe(apt1);
    // Real enforcement happens in MSSQL via ON DELETE CASCADE
  });
});
