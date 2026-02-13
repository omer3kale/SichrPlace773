-- docs/sql/MESSAGES-SCHEMA.sql
-- Messages table: Tracks messages between users about apartments or inquiries
-- Single source of truth for messaging conversations

CREATE TABLE [Messages] (
  id UNIQUEIDENTIFIER PRIMARY KEY DEFAULT NEWID(),
  sender_id UNIQUEIDENTIFIER NOT NULL,
  recipient_id UNIQUEIDENTIFIER NOT NULL,
  apartment_id UNIQUEIDENTIFIER NULL,
  content NVARCHAR(2000) NOT NULL,
  is_read BIT NOT NULL DEFAULT 0,
  created_at DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME()
);

-- Support efficient conversation retrieval for a user (both sent and received)
CREATE INDEX [IX_Messages_SenderId_RecipientId_CreatedAt]
  ON [Messages](sender_id, recipient_id, created_at DESC);

-- Support efficient inbox queries: find messages to user sorted by recency
CREATE INDEX [IX_Messages_RecipientId_IsRead_CreatedAt]
  ON [Messages](recipient_id, is_read, created_at DESC);

-- Support queries of messages for a specific conversation thread
CREATE INDEX [IX_Messages_RecipientId_SenderId_CreatedAt]
  ON [Messages](recipient_id, sender_id, created_at DESC);

-- Foreign key constraints (comment if Users or Apartments not created yet)
-- FK to Users table (sender):
-- ALTER TABLE [Messages]
--   ADD CONSTRAINT [FK_Messages_SenderId]
--   FOREIGN KEY (sender_id) REFERENCES [Users](id) ON DELETE CASCADE;

-- FK to Users table (recipient):
-- ALTER TABLE [Messages]
--   ADD CONSTRAINT [FK_Messages_RecipientId]
--   FOREIGN KEY (recipient_id) REFERENCES [Users](id) ON DELETE CASCADE;

-- FK to Apartments table (optional):
-- ALTER TABLE [Messages]
--   ADD CONSTRAINT [FK_Messages_ApartmentId]
--   FOREIGN KEY (apartment_id) REFERENCES [Apartments](id) ON DELETE SET NULL;

-- Field documentation:
-- id: UNIQUEIDENTIFIER - Primary key, auto-generated NEWID()
-- sender_id: UNIQUEIDENTIFIER - FK to Users table; message author
-- recipient_id: UNIQUEIDENTIFIER - FK to Users table; message recipient
-- apartment_id: UNIQUEIDENTIFIER NULL - FK to Apartments table (optional); links message to context
--   NULL when message is not about a specific apartment (general inquiry)
--   SET to apartment ID when tenant asks about specific apartment
-- content: NVARCHAR(2000) - Message body text
-- is_read: BIT - 0=unread, 1=read (NOT NULL, DEFAULT 0)
-- created_at: DATETIME2 - Timestamp when message was sent; auto-generated UTC time

-- Design notes:
-- - Messages are directional: sender_id sends to recipient_id
-- - apartment_id is optional, allowing both apartment-specific and general messages
-- - Cascading delete on sender/recipient ensures cleanup when user is deleted
-- - apartment_id uses SET NULL on cascade (message stays but loses apartment context)
-- - is_read flag allows marking messages as read without deletion
-- - created_at supports chronological message ordering in conversation threads
-- - Compound indexes support:
--   1. "Get conversation between two users" (sender_id, recipient_id)
--   2. "Get inbox for user" (recipient_id, is_read, created_at DESC)
--   3. "Get conversation thread with one user" (recipient_id, sender_id, created_at DESC)
