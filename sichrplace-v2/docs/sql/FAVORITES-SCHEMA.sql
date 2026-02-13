-- docs/sql/FAVORITES-SCHEMA.sql
-- Favorites table: Tracks user's saved apartments
-- Single source of truth for favorite relationships

CREATE TABLE [Favorites] (
  id UNIQUEIDENTIFIER PRIMARY KEY DEFAULT NEWID(),
  user_id UNIQUEIDENTIFIER NOT NULL,
  apartment_id UNIQUEIDENTIFIER NOT NULL,
  created_at DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME()
);

-- Ensure no duplicate favorites for same user+apartment pair
CREATE UNIQUE INDEX [IX_Favorites_UserId_ApartmentId] 
  ON [Favorites](user_id, apartment_id);

-- Support efficient queries by user
CREATE INDEX [IX_Favorites_UserId] 
  ON [Favorites](user_id, created_at DESC);

-- Support efficient queries by apartment (for analytics/owner features)
CREATE INDEX [IX_Favorites_ApartmentId] 
  ON [Favorites](apartment_id);

-- Foreign key constraints (comment if Users or Apartments not created yet)
-- FK to Users table (when created):
-- ALTER TABLE [Favorites] 
--   ADD CONSTRAINT [FK_Favorites_UserId] 
--   FOREIGN KEY (user_id) REFERENCES [Users](id) ON DELETE CASCADE;

-- FK to Apartments table:
-- ALTER TABLE [Favorites]
--   ADD CONSTRAINT [FK_Favorites_ApartmentId]
--   FOREIGN KEY (apartment_id) REFERENCES [Apartments](id) ON DELETE CASCADE;

-- Field documentation:
-- id: UNIQUEIDENTIFIER - Primary key, auto-generated NEWID()
-- user_id: UNIQUEIDENTIFIER - FK to Users table; deletes cascade
-- apartment_id: UNIQUEIDENTIFIER - FK to Apartments table; deletes cascade
-- created_at: DATETIME2 - Timestamp when favorite was created; auto-generated UTC time

-- Design notes:
-- - UNIQUE (user_id, apartment_id) prevents duplicate favorites
-- - Favorites are ephemeral and tied to user/apartment lifecycle
-- - Cascading delete ensures data integrity when user or apartment is deleted
-- - No soft deletes needed; just delete the row
-- - created_at supports showing "recently favorited" listings
