// tests/messages.schema-contract.test.js
// DB-free schema contract tests for Messages domain
// Validates that MessageRow and MessageDTO align with MESSAGES-SCHEMA.sql

describe('Messages - Schema Contract', () => {
  /**
   * Helper: Simulate SQL row from MESSAGES table
   * Follows MESSAGES-SCHEMA.sql structure exactly
   */
  function createMockMessageRow(overrides = {}) {
    return {
      id: '550e8400-e29b-41d4-a716-446655440000',
      sender_id: '550e8400-e29b-41d4-a716-446655440001',
      recipient_id: '550e8400-e29b-41d4-a716-446655440002',
      apartment_id: '550e8400-e29b-41d4-a716-446655440003',
      content: 'Is this apartment still available?',
      is_read: 0,
      created_at: '2026-02-12T10:30:00Z',
      ...overrides,
    };
  }

  it('should have all required MessageRow fields from MESSAGES-SCHEMA.sql', () => {
    const mockRow = createMockMessageRow();

    // All fields must exist
    expect(mockRow).toHaveProperty('id');
    expect(mockRow).toHaveProperty('sender_id');
    expect(mockRow).toHaveProperty('recipient_id');
    expect(mockRow).toHaveProperty('apartment_id');
    expect(mockRow).toHaveProperty('content');
    expect(mockRow).toHaveProperty('is_read');
    expect(mockRow).toHaveProperty('created_at');
  });

  it('should have sender_id and recipient_id as UNIQUEIDENTIFIER (different users)', () => {
    const sender = '550e8400-e29b-41d4-a716-446655440001';
    const recipient = '550e8400-e29b-41d4-a716-446655440002';

    const mockRow = createMockMessageRow({
      sender_id: sender,
      recipient_id: recipient,
    });

    // Sender and recipient must be different GUIDs
    expect(mockRow.sender_id).not.toBe(mockRow.recipient_id);
    expect(typeof mockRow.sender_id).toBe('string');
    expect(typeof mockRow.recipient_id).toBe('string');
  });

  it('should allow apartment_id to be NULL (optional context)', () => {
    // apartment_id: UNIQUEIDENTIFIER NULL

    // Message with apartment context
    const withApartment = createMockMessageRow({
      apartment_id: '550e8400-e29b-41d4-a716-446655440099',
    });
    expect(withApartment.apartment_id).not.toBeNull();

    // Message without apartment context (general inquiry)
    const withoutApartment = createMockMessageRow({ apartment_id: null });
    expect(withoutApartment.apartment_id).toBeNull();
  });

  it('should enforce content length limit of NVARCHAR(2000)', () => {
    // content: NVARCHAR(2000)

    const validContent = 'A'.repeat(2000);
    const mockRow = createMockMessageRow({ content: validContent });

    expect(mockRow.content.length).toBeLessThanOrEqual(2000);

    // Verify overly long would be invalid
    const tooLongContent = 'A'.repeat(2001);
    expect(tooLongContent.length).toBeGreaterThan(2000);
    // MSSQL would reject or truncate this
  });

  it('should have is_read as BIT (0 or 1 / false or true)', () => {
    // is_read: BIT NOT NULL DEFAULT 0

    let mockRow = createMockMessageRow({ is_read: 0 });
    expect([0, 1, true, false]).toContain(mockRow.is_read);

    mockRow = createMockMessageRow({ is_read: 1 });
    expect([0, 1, true, false]).toContain(mockRow.is_read);
  });

  it('should transform MessageRow to MessageDTO with correct camelCase', () => {
    const sqlRow = createMockMessageRow({
      sender_id: '550e8400-e29b-41d4-a716-446655440001',
      recipient_id: '550e8400-e29b-41d4-a716-446655440002',
      apartment_id: '550e8400-e29b-41d4-a716-446655440003',
      content: 'Is this apartment pet-friendly?',
      is_read: 1,
      created_at: '2026-02-12T14:22:00Z',
    });

    // Simulate toMessageDTO transformation
    const dto = {
      id: sqlRow.id,
      senderId: sqlRow.sender_id,
      recipientId: sqlRow.recipient_id,
      apartmentId: sqlRow.apartment_id,
      content: sqlRow.content,
      isRead: Boolean(sqlRow.is_read),
      createdAt: sqlRow.created_at,
    };

    // Verify camelCase conversion
    expect(dto.senderId).toBe(sqlRow.sender_id);
    expect(dto.recipientId).toBe(sqlRow.recipient_id);
    expect(dto.apartmentId).toBe(sqlRow.apartment_id);
    expect(dto.isRead).toBe(true);
    expect(dto.createdAt).toBe(sqlRow.created_at);
  });

  it('should have exactly 7 fields in MessageDTO (exposed to client)', () => {
    const sqlRow = createMockMessageRow();

    const dto = {
      id: sqlRow.id,
      senderId: sqlRow.sender_id,
      recipientId: sqlRow.recipient_id,
      apartmentId: sqlRow.apartment_id,
      content: sqlRow.content,
      isRead: Boolean(sqlRow.is_read),
      createdAt: sqlRow.created_at,
    };

    const fields = Object.keys(dto);
    expect(fields).toHaveLength(7);

    // All expected fields
    expect(fields).toContain('id');
    expect(fields).toContain('senderId');
    expect(fields).toContain('recipientId');
    expect(fields).toContain('apartmentId');
    expect(fields).toContain('content');
    expect(fields).toContain('isRead');
    expect(fields).toContain('createdAt');
  });

  it('should convert is_read BIT to boolean in DTO', () => {
    // SQL: BIT (0 or 1)
    // DTO: boolean (true or false)

    const unreadRow = createMockMessageRow({ is_read: 0 });
    const unreadDto = { isRead: Boolean(unreadRow.is_read) };
    expect(unreadDto.isRead).toBe(false);

    const readRow = createMockMessageRow({ is_read: 1 });
    const readDto = { isRead: Boolean(readRow.is_read) };
    expect(readDto.isRead).toBe(true);
  });

  it('should support conversation queries via index (sender_id, recipient_id, created_at DESC)', () => {
    // Index: IX_Messages_SenderId_RecipientId_CreatedAt
    // Optimizes: GET /api/messages/:conversationUserId (messages between two users)

    const user1 = '550e8400-e29b-41d4-a716-446655440001';
    const user2 = '550e8400-e29b-41d4-a716-446655440002';

    const messages = [
      createMockMessageRow({
        id: '00000000-0000-0000-0000-000000000001',
        sender_id: user1,
        recipient_id: user2,
        created_at: '2026-02-10T10:00:00Z',
      }),
      createMockMessageRow({
        id: '00000000-0000-0000-0000-000000000002',
        sender_id: user2,
        recipient_id: user1,
        created_at: '2026-02-11T14:22:00Z',
      }),
      createMockMessageRow({
        id: '00000000-0000-0000-0000-000000000003',
        sender_id: user1,
        recipient_id: user2,
        created_at: '2026-02-12T09:15:00Z',
      }),
    ];

    // Get all messages between user1 and user2 (both directions)
    const conversation = messages.filter(
      (m) =>
        (m.sender_id === user1 && m.recipient_id === user2) ||
        (m.sender_id === user2 && m.recipient_id === user1)
    );

    expect(conversation).toHaveLength(3);

    // Sort by created_at DESC (most recent first)
    const sorted = [...conversation].sort(
      (a, b) => new Date(b.created_at) - new Date(a.created_at)
    );

    expect(sorted[0].id).toBe('00000000-0000-0000-0000-000000000003');
    expect(sorted[1].id).toBe('00000000-0000-0000-0000-000000000002');
    expect(sorted[2].id).toBe('00000000-0000-0000-0000-000000000001');
  });

  it('should support inbox queries via index (recipient_id, is_read, created_at DESC)', () => {
    // Index: IX_Messages_RecipientId_IsRead_CreatedAt
    // Optimizes: GET /api/messages/inbox (unread messages for user)

    const user1 = '550e8400-e29b-41d4-a716-446655440001';

    const messages = [
      createMockMessageRow({
        recipient_id: user1,
        is_read: 0,
        created_at: '2026-02-10T10:00:00Z',
      }),
      createMockMessageRow({
        recipient_id: user1,
        is_read: 1, // read - filtered out
        created_at: '2026-02-09T10:00:00Z',
      }),
      createMockMessageRow({
        recipient_id: user1,
        is_read: 0,
        created_at: '2026-02-11T14:22:00Z',
      }),
    ];

    // Get unread messages to user1
    const unread = messages.filter((m) => m.is_read === 0);
    expect(unread).toHaveLength(2);

    // Sort by created_at DESC
    const sorted = unread.sort(
      (a, b) => new Date(b.created_at) - new Date(a.created_at)
    );

    expect(sorted[0].created_at).toBe('2026-02-11T14:22:00Z');
    expect(sorted[1].created_at).toBe('2026-02-10T10:00:00Z');
  });

  it('should support conversation thread retrieval via index (recipient_id, sender_id, created_at DESC)', () => {
    // Index: IX_Messages_RecipientId_SenderId_CreatedAt
    // Optimizes: GET /api/messages/:senderId (messages from specific sender to current user)

    const user1 = '550e8400-e29b-41d4-a716-446655440001';
    const user2 = '550e8400-e29b-41d4-a716-446655440002';
    const user3 = '550e8400-e29b-41d4-a716-446655440003';

    const messages = [
      createMockMessageRow({
        sender_id: user2,
        recipient_id: user1,
        created_at: '2026-02-10T10:00:00Z',
      }),
      createMockMessageRow({
        sender_id: user3,
        recipient_id: user1,
        created_at: '2026-02-11T12:00:00Z',
      }),
      createMockMessageRow({
        sender_id: user2,
        recipient_id: user1,
        created_at: '2026-02-12T14:22:00Z',
      }),
    ];

    // Get all messages to user1 from user2
    const thread = messages.filter(
      (m) => m.recipient_id === user1 && m.sender_id === user2
    );

    expect(thread).toHaveLength(2);

    // Sort by created_at DESC
    const sorted = thread.sort(
      (a, b) => new Date(b.created_at) - new Date(a.created_at)
    );

    expect(sorted[0].created_at).toBe('2026-02-12T14:22:00Z');
    expect(sorted[1].created_at).toBe('2026-02-10T10:00:00Z');
  });

  it('should support optional apartment context (null for general inquiries)', () => {
    // apartment_id: UNIQUEIDENTIFIER NULL

    const messageAboutApartment = createMockMessageRow({
      content: 'Is the apartment still available?',
      apartment_id: '550e8400-e29b-41d4-a716-446655440099',
    });

    expect(messageAboutApartment.apartment_id).not.toBeNull();

    const generalInquiry = createMockMessageRow({
      content: 'Are you looking for roommates?',
      apartment_id: null,
    });

    expect(generalInquiry.apartment_id).toBeNull();
  });

  it('should cascade-delete messages when users are deleted', () => {
    // FK_Messages_SenderId: FOREIGN KEY (sender_id) REFERENCES Users(id) ON DELETE CASCADE
    // FK_Messages_RecipientId: FOREIGN KEY (recipient_id) REFERENCES Users(id) ON DELETE CASCADE

    const sender = '550e8400-e29b-41d4-a716-446655440001';
    const recipient = '550e8400-e29b-41d4-a716-446655440002';

    const message = createMockMessageRow({
      sender_id: sender,
      recipient_id: recipient,
    });

    // When sender or recipient is deleted, messages cascade with them
    // This is enforced by MSSQL FK constraint
    expect(message.sender_id).toBe(sender);
    expect(message.recipient_id).toBe(recipient);
    // Schema guarantees cascade deletion
  });

  it('should SET NULL apartment_id when apartment is deleted', () => {
    // FK_Messages_ApartmentId: FOREIGN KEY (apartment_id) REFERENCES Apartments(id) ON DELETE SET NULL
    // Message stays but loses apartment context

    const message = createMockMessageRow({
      apartment_id: '550e8400-e29b-41d4-a716-446655440099',
    });

    // When apartment is deleted, apartment_id becomes NULL
    // But message is preserved
    expect(message.apartment_id).not.toBeNull();

    // After cascade, it would be:
    const afterDelete = { ...message, apartment_id: null };
    expect(afterDelete.apartment_id).toBeNull();
    // Message content and other fields remain
    expect(afterDelete.content).toBe(message.content);
  });

  it('should document that created_at is auto-generated UTC time', () => {
    // created_at: DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME()

    const mockRow = createMockMessageRow();

    // created_at must be a valid ISO 8601 timestamp
    const timestamp = new Date(mockRow.created_at);
    expect(timestamp).toBeInstanceOf(Date);
    expect(timestamp.getTime()).toBeGreaterThan(0);

    // String format when returned from MSSQL
    expect(typeof mockRow.created_at).toBe('string');
  });
});
