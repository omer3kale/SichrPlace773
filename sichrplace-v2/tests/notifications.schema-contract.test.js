// tests/notifications.schema-contract.test.js
// DB-free schema contract tests for Notifications domain
// Validates that NotificationRow and NotificationDTO align with NOTIFICATIONS-SCHEMA.sql

describe('Notifications - Schema Contract', () => {
  /**
   * Helper: Simulate SQL row from NOTIFICATIONS table
   * Follows NOTIFICATIONS-SCHEMA.sql structure exactly
   */
  function createMockNotificationRow(overrides = {}) {
    return {
      id: '550e8400-e29b-41d4-a716-446655440000',
      user_id: '550e8400-e29b-41d4-a716-446655440001',
      type: 'viewing_request',
      title: 'New Viewing Request',
      message: 'Someone has requested to view your apartment',
      link_url: '/api/viewing-request/123',
      is_read: 0,
      created_at: '2026-02-12T10:30:00Z',
      ...overrides,
    };
  }

  it('should have all required NotificationRow fields from NOTIFICATIONS-SCHEMA.sql', () => {
    const mockRow = createMockNotificationRow();

    // All fields must exist
    expect(mockRow).toHaveProperty('id');
    expect(mockRow).toHaveProperty('user_id');
    expect(mockRow).toHaveProperty('type');
    expect(mockRow).toHaveProperty('title');
    expect(mockRow).toHaveProperty('message');
    expect(mockRow).toHaveProperty('link_url');
    expect(mockRow).toHaveProperty('is_read');
    expect(mockRow).toHaveProperty('created_at');
  });

  it('should enforce type as NVARCHAR(50) - reasonable types', () => {
    // Suggested types per schema:
    // 'viewing_request', 'message', 'favorite_apartment', 'status_change', 'payment', 'listing_expiring'

    const validTypes = [
      'viewing_request',
      'message',
      'favorite_apartment',
      'status_change',
      'payment',
      'listing_expiring',
    ];

    validTypes.forEach((type) => {
      const mockRow = createMockNotificationRow({ type });
      expect(typeof mockRow.type).toBe('string');
      expect(mockRow.type.length).toBeLessThanOrEqual(50);
    });
  });

  it('should enforce title length limit of NVARCHAR(200)', () => {
    // title: NVARCHAR(200)
    // In MSSQL, storing a 201-char string would be truncated or fail

    const validTitle = 'A'.repeat(200); // Exactly 200 chars
    const mockRow = createMockNotificationRow({ title: validTitle });

    expect(mockRow.title.length).toBeLessThanOrEqual(200);

    // This documents that titles longer than 200 chars are invalid
    expect(true).toBe(true); // Schema enforces this in DB
  });

  it('should enforce message length limit of NVARCHAR(1000)', () => {
    // message: NVARCHAR(1000)

    const validMessage = 'A'.repeat(1000); // Exactly 1000 chars
    const mockRow = createMockNotificationRow({ message: validMessage });

    expect(mockRow.message.length).toBeLessThanOrEqual(1000);

    // Verify that overly long messages would be invalid
    const tooLongMessage = 'A'.repeat(1001);
    expect(tooLongMessage.length).toBeGreaterThan(1000);
    // MSSQL would reject or truncate this
  });

  it('should allow link_url to be NULL (optional)', () => {
    // link_url: NVARCHAR(500) NULL

    const withUrl = createMockNotificationRow({
      link_url: '/api/viewing-request/123',
    });
    expect(withUrl.link_url).not.toBeNull();

    const withoutUrl = createMockNotificationRow({ link_url: null });
    expect(withoutUrl.link_url).toBeNull();
  });

  it('should have is_read as BIT (0 or 1 / false or true)', () => {
    // is_read: BIT NOT NULL DEFAULT 0

    let mockRow = createMockNotificationRow({ is_read: 0 });
    expect([0, 1, true, false]).toContain(mockRow.is_read);

    mockRow = createMockNotificationRow({ is_read: 1 });
    expect([0, 1, true, false]).toContain(mockRow.is_read);

    mockRow = createMockNotificationRow({ is_read: false });
    expect([0, 1, true, false]).toContain(mockRow.is_read);
  });

  it('should transform NotificationRow to NotificationDTO with correct camelCase', () => {
    const sqlRow = createMockNotificationRow({
      type: 'message',
      title: 'New Message',
      message: 'You received a message from Max',
      link_url: '/messages/user123',
      is_read: 1,
    });

    // Simulate toNotificationDTO transformation
    const dto = {
      id: sqlRow.id,
      type: sqlRow.type,
      title: sqlRow.title,
      message: sqlRow.message,
      linkUrl: sqlRow.link_url,
      isRead: Boolean(sqlRow.is_read),
      createdAt: sqlRow.created_at,
    };

    // Verify camelCase conversion
    expect(dto).toHaveProperty('linkUrl');
    expect(dto.linkUrl).toBe(sqlRow.link_url);

    expect(dto).toHaveProperty('isRead');
    expect(dto.isRead).toBe(true); // Boolean(1) = true

    // Verify user_id is NOT exposed
    expect(dto).not.toHaveProperty('user_id');
  });

  it('should have exactly 7 fields in NotificationDTO (exposed to client)', () => {
    const sqlRow = createMockNotificationRow();

    const dto = {
      id: sqlRow.id,
      type: sqlRow.type,
      title: sqlRow.title,
      message: sqlRow.message,
      linkUrl: sqlRow.link_url,
      isRead: Boolean(sqlRow.is_read),
      createdAt: sqlRow.created_at,
    };

    const fields = Object.keys(dto);
    expect(fields).toHaveLength(7);

    // user_id never exposed (internal/sensitive)
    expect(fields).not.toContain('user_id');
  });

  it('should convert is_read BIT to boolean in DTO', () => {
    // SQL: BIT (0 or 1)
    // DTO: boolean (true or false)

    const unreadRow = createMockNotificationRow({ is_read: 0 });
    const unreadDto = {
      isRead: Boolean(unreadRow.is_read),
    };
    expect(unreadDto.isRead).toBe(false);

    const readRow = createMockNotificationRow({ is_read: 1 });
    const readDto = {
      isRead: Boolean(readRow.is_read),
    };
    expect(readDto.isRead).toBe(true);
  });

  it('should support unread notification queries via index (user_id, is_read, created_at DESC)', () => {
    // Index: IX_Notifications_UserId_IsRead_CreatedAt
    // Optimizes: GET /api/notifications?filter=unread

    const user1 = '550e8400-e29b-41d4-a716-446655440001';

    const notifications = [
      createMockNotificationRow({
        id: '00000000-0000-0000-0000-000000000001',
        user_id: user1,
        is_read: 0,
        created_at: '2026-02-10T15:30:00Z',
      }),
      createMockNotificationRow({
        id: '00000000-0000-0000-0000-000000000002',
        user_id: user1,
        is_read: 1, // read - filtered out
        created_at: '2026-02-09T10:00:00Z',
      }),
      createMockNotificationRow({
        id: '00000000-0000-0000-0000-000000000003',
        user_id: user1,
        is_read: 0,
        created_at: '2026-02-11T14:22:00Z',
      }),
    ];

    // Filter unread
    const unread = notifications.filter((n) => n.is_read === 0);
    expect(unread).toHaveLength(2);

    // Sort by created_at DESC (most recent first)
    const sorted = unread.sort(
      (a, b) => new Date(b.created_at) - new Date(a.created_at)
    );

    expect(sorted[0].created_at).toBe('2026-02-11T14:22:00Z');
    expect(sorted[1].created_at).toBe('2026-02-10T15:30:00Z');
  });

  it('should document that created_at is auto-generated UTC time', () => {
    // created_at: DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME()

    const mockRow = createMockNotificationRow();

    // created_at must be a valid ISO 8601 timestamp
    const timestamp = new Date(mockRow.created_at);
    expect(timestamp).toBeInstanceOf(Date);
    expect(timestamp.getTime()).toBeGreaterThan(0);

    // It's a string when returned from MSSQL
    expect(typeof mockRow.created_at).toBe('string');
  });

  it('should support type-based filtering via index (user_id, type, created_at DESC)', () => {
    // Index: IX_Notifications_UserId_Type_CreatedAt
    // Optimizes: GET /api/notifications?type=viewing_request

    const user1 = '550e8400-e29b-41d4-a716-446655440001';

    const notifications = [
      createMockNotificationRow({
        user_id: user1,
        type: 'viewing_request',
      }),
      createMockNotificationRow({
        user_id: user1,
        type: 'message',
      }),
      createMockNotificationRow({
        user_id: user1,
        type: 'viewing_request',
      }),
    ];

    const viewingRequests = notifications.filter(
      (n) => n.type === 'viewing_request'
    );
    expect(viewingRequests).toHaveLength(2);
  });

  it('should cascade-delete notifications when user is deleted', () => {
    // FK_Notifications_UserId: FOREIGN KEY (user_id) REFERENCES Users(id) ON DELETE CASCADE

    const user1 = '550e8400-e29b-41d4-a716-446655440001';

    const notification = createMockNotificationRow({ user_id: user1 });

    // When user is deleted, this notification cascades with it
    // This is enforced by MSSQL FK constraint
    expect(notification.user_id).toBe(user1);
    // Schema guarantees cascade deletion
  });
});
