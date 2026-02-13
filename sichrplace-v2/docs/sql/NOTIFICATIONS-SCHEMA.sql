-- docs/sql/NOTIFICATIONS-SCHEMA.sql
-- Notifications table: Tracks user notifications for viewing requests, messages, favorites, etc.
-- Single source of truth for notification state

CREATE TABLE [Notifications] (
  id UNIQUEIDENTIFIER PRIMARY KEY DEFAULT NEWID(),
  user_id UNIQUEIDENTIFIER NOT NULL,
  type NVARCHAR(50) NOT NULL,
  title NVARCHAR(200) NOT NULL,
  message NVARCHAR(1000) NOT NULL,
  link_url NVARCHAR(500) NULL,
  is_read BIT NOT NULL DEFAULT 0,
  created_at DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME()
);

-- Support efficient queries: list unread/read notifications for user, sorted by recency
CREATE INDEX [IX_Notifications_UserId_IsRead_CreatedAt] 
  ON [Notifications](user_id, is_read, created_at DESC);

-- Support finding notifications by type (for targeted queries)
CREATE INDEX [IX_Notifications_UserId_Type_CreatedAt] 
  ON [Notifications](user_id, type, created_at DESC);

-- Foreign key constraint (comment if Users not created yet)
-- FK to Users table:
-- ALTER TABLE [Notifications]
--   ADD CONSTRAINT [FK_Notifications_UserId]
--   FOREIGN KEY (user_id) REFERENCES [Users](id) ON DELETE CASCADE;

-- Field documentation:
-- id: UNIQUEIDENTIFIER - Primary key, auto-generated NEWID()
-- user_id: UNIQUEIDENTIFIER - FK to Users table; target recipient of notification
-- type: NVARCHAR(50) - Notification type for filtering/categorization
--   Suggested values: 'viewing_request', 'message', 'favorite_apartment', 'status_change', 'payment', 'listing_expiring'
-- title: NVARCHAR(200) - Short notification title for push/email
-- message: NVARCHAR(1000) - Full notification message for UI display
-- link_url: NVARCHAR(500) NULL - Optional deep link (e.g., /apartment/123, /messages/userId)
-- is_read: BIT - 0=unread, 1=read (NOT NULL, DEFAULT 0)
-- created_at: DATETIME2 - Timestamp when notification was created; auto-generated UTC time

-- Design notes:
-- - Notifications are created by helpers when domain events occur (viewing request, messages, status changes)
-- - is_read flag allows marking individual or all notifications as read (no deletion, just mark read)
-- - type and link_url enable UI to display appropriate icon/action for each notification
-- - Cascading delete on user ensures cleanup when user account is deleted
-- - created_at supports sorting notifications chronologically
-- - Compound index (user_id, is_read, created_at DESC) optimizes "get unread for user" queries
