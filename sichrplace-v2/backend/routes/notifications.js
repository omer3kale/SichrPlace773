// backend/routes/notifications.js
// Routes for managing user's notifications
// Schema source of truth: docs/sql/NOTIFICATIONS-SCHEMA.sql

/**
 * @typedef {Object} NotificationRow
 * Raw row from NOTIFICATIONS table in MSSQL
 * @property {string} id - UNIQUEIDENTIFIER (primary key)
 * @property {string} user_id - UNIQUEIDENTIFIER (FK to Users)
 * @property {string} type - NVARCHAR(50) notification type
 * @property {string} title - NVARCHAR(200) notification title
 * @property {string} message - NVARCHAR(1000) full message
 * @property {string | null} link_url - NVARCHAR(500) optional deep link
 * @property {number} is_read - BIT (0 = unread, 1 = read)
 * @property {string} created_at - DATETIME2 (ISO 8601 timestamp)
 */

/**
 * @typedef {Object} NotificationDTO
 * Transformed notification for client consumption
 * @property {string} id - Notification identifier
 * @property {string} type - Notification type (viewing_request, message, etc.)
 * @property {string} title - Short title for display
 * @property {string} message - Full message text
 * @property {string | null} linkUrl - Optional action link
 * @property {boolean} isRead - Whether user has read this notification
 * @property {string} createdAt - When notification was created (ISO 8601)
 */

/**
 * Convert NotificationRow (SQL snake_case) to NotificationDTO (JavaScript camelCase)
 * @param {NotificationRow} sqlRow
 * @returns {NotificationDTO}
 */
function toNotificationDTO(sqlRow) {
  if (!sqlRow) return {};
  return {
    id: sqlRow.id,
    type: sqlRow.type,
    title: sqlRow.title,
    message: sqlRow.message,
    linkUrl: sqlRow.link_url,
    isRead: Boolean(sqlRow.is_read),
    createdAt: sqlRow.created_at,
  };
}

/**
 * GET /api/notifications
 * List user's notifications
 * Query params:
 *   - filter: 'unread' | 'all' (default 'unread')
 *   - type: string (optional, filter by type)
 *   - skip: number (default 0)
 *   - limit: number (default 20, max 100)
 * Response: { notifications: NotificationDTO[], total: number }
 */
async function listNotifications(req, res) {
  // TODO: Implement after MSSQL available
  res.status(503).json({
    error: 'Database not available',
    message: 'Notifications service is not yet available',
  });
}

/**
 * POST /api/notifications/:id/read
 * Mark a single notification as read
 * Response: { notification: NotificationDTO }
 * Error: 404 if not found
 */
async function markNotificationRead(req, res) {
  // TODO: Implement after MSSQL available
  res.status(503).json({
    error: 'Database not available',
    message: 'Notifications service is not yet available',
  });
}

/**
 * POST /api/notifications/read-all
 * Mark all notifications for user as read
 * Response: { markedCount: number }
 */
async function markAllNotificationsRead(req, res) {
  // TODO: Implement after MSSQL available
  res.status(503).json({
    error: 'Database not available',
    message: 'Notifications service is not yet available',
  });
}

module.exports = {
  listNotifications,
  markNotificationRead,
  markAllNotificationsRead,
};
