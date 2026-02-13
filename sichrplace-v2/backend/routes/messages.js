// backend/routes/messages.js
// Routes for user-to-user messaging system
// Schema source of truth: docs/sql/MESSAGES-SCHEMA.sql

/**
 * @typedef {Object} MessageRow
 * Raw row from MESSAGES table in MSSQL
 * @property {string} id - UNIQUEIDENTIFIER (primary key)
 * @property {string} sender_id - UNIQUEIDENTIFIER (FK to Users)
 * @property {string} recipient_id - UNIQUEIDENTIFIER (FK to Users)
 * @property {string | null} apartment_id - UNIQUEIDENTIFIER (FK to Apartments, nullable)
 * @property {string} content - NVARCHAR(2000) message body
 * @property {number} is_read - BIT (0 = unread, 1 = read)
 * @property {string} created_at - DATETIME2 (ISO 8601 timestamp)
 */

/**
 * @typedef {Object} MessageDTO
 * Transformed message for client consumption
 * @property {string} id - Message identifier
 * @property {string} senderId - Message author identifier
 * @property {string} recipientId - Message recipient identifier
 * @property {string | null} apartmentId - Optional apartment context
 * @property {string} content - Message body text
 * @property {boolean} isRead - Whether recipient has read this message
 * @property {string} createdAt - When message was sent (ISO 8601)
 */

/**
 * Convert MessageRow (SQL snake_case) to MessageDTO (JavaScript camelCase)
 * @param {MessageRow} sqlRow
 * @returns {MessageDTO}
 */
function toMessageDTO(sqlRow) {
  if (!sqlRow) return {};
  return {
    id: sqlRow.id,
    senderId: sqlRow.sender_id,
    recipientId: sqlRow.recipient_id,
    apartmentId: sqlRow.apartment_id,
    content: sqlRow.content,
    isRead: Boolean(sqlRow.is_read),
    createdAt: sqlRow.created_at,
  };
}

/**
 * GET /api/messages/conversations
 * List all unique conversations for authenticated user
 * A conversation is a unique (user, otherUser) pair
 * Response:
 * {
 *   conversations: [
 *     {
 *       otherUserId: string,
 *       otherUserName?: string,
 *       lastMessageAt: string (ISO 8601),
 *       unreadCount: number,
 *       lastMessage?: string (preview)
 *     },
 *     ...
 *   ]
 * }
 */
async function listConversations(req, res) {
  // TODO: Implement after MSSQL available
  res.status(503).json({
    error: 'Database not available',
    message: 'Messages service is not yet available',
  });
}

/**
 * GET /api/messages/:conversationUserId
 * List messages in a conversation between authenticated user and another user
 * Query params:
 *   - skip: number (default 0)
 *   - limit: number (default 50, max 200)
 * Response: { messages: MessageDTO[], total: number }
 */
async function listMessagesInConversation(req, res) {
  // TODO: Implement after MSSQL available
  res.status(503).json({
    error: 'Database not available',
    message: 'Messages service is not yet available',
  });
}

/**
 * POST /api/messages
 * Send a message from authenticated user to another user
 * Request body:
 * {
 *   recipientId: string,
 *   content: string (max 2000 chars),
 *   apartmentId?: string (optional, context apartment)
 * }
 * Response: { message: MessageDTO }
 * Error: 400 if content too long, 404 if recipient doesn't exist
 */
async function sendMessage(req, res) {
  // TODO: Implement after MSSQL available
  res.status(503).json({
    error: 'Database not available',
    message: 'Messages service is not yet available',
  });
}

/**
 * POST /api/messages/:id/read
 * Mark a message as read by recipient
 * Response: { message: MessageDTO }
 * Error: 404 if not found, 403 if user is not recipient
 */
async function markMessageRead(req, res) {
  // TODO: Implement after MSSQL available
  res.status(503).json({
    error: 'Database not available',
    message: 'Messages service is not yet available',
  });
}

module.exports = {
  listConversations,
  listMessagesInConversation,
  sendMessage,
  markMessageRead,
};
