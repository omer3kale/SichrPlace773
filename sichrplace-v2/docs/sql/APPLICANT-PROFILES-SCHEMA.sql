-- APPLICANT-PROFILES-SCHEMA.sql
-- MSSQL table structure for applicant profiles (tenant preferences and requirements)
-- This is the source of truth for the ApplicantProfiles domain
-- Field names are snake_case in the database, transformed to camelCase in JavaScript via dto.js

CREATE TABLE [ApplicantProfiles] (
    id UNIQUEIDENTIFIER PRIMARY KEY DEFAULT NEWID(),
    
    -- Foreign key to Users table (relationships)
    -- CONSTRAINT FK_ApplicantProfiles_Users FOREIGN KEY (user_id) REFERENCES [Users](id) ON DELETE CASCADE
    user_id UNIQUEIDENTIFIER NOT NULL UNIQUE,
    
    -- Basic personal information
    first_name NVARCHAR(100) NOT NULL,
    last_name NVARCHAR(100) NOT NULL,
    email NVARCHAR(255) NOT NULL,
    phone NVARCHAR(50) NULL,
    
    -- Location preferences
    city NVARCHAR(100) NULL,
    
    -- Career and income
    occupation NVARCHAR(100) NULL,
    employment_status NVARCHAR(50) NULL,
    net_income_eur INT NULL,
    
    -- Rental budget (core matching criteria)
    -- max_rent_eur: maximum monthly rent the applicant can pay
    max_rent_eur INT NULL,
    
    -- Property requirements
    min_rooms DECIMAL(3,1) NULL,  -- e.g., 1.0, 1.5, 2.0
    
    -- Move-in timing
    preferred_move_in DATE NULL,  -- Preferred move-in date
    earliest_move_in DATE NULL,   -- Earliest acceptable move-in date
    
    -- Lifestyle and compatibility flags
    has_pets BIT NOT NULL DEFAULT 0,
    smokes BIT NOT NULL DEFAULT 0,
    allows_sharing BIT NOT NULL DEFAULT 0,
    is_student BIT NOT NULL DEFAULT 0,
    
    -- Free-form notes (max 1000 chars)
    notes NVARCHAR(1000) NULL,
    
    -- Audit timestamps
    created_at DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME(),
    updated_at DATETIME2 NULL
);

-- Indexes for common queries
CREATE INDEX IX_ApplicantProfiles_UserId ON [ApplicantProfiles](user_id);
CREATE INDEX IX_ApplicantProfiles_City ON [ApplicantProfiles](city);
CREATE INDEX IX_ApplicantProfiles_MaxRentEUR ON [ApplicantProfiles](max_rent_eur);
CREATE INDEX IX_ApplicantProfiles_CreatedAt ON [ApplicantProfiles](created_at);
CREATE INDEX IX_ApplicantProfiles_PreferredMoveIn ON [ApplicantProfiles](preferred_move_in);

-- Composite index for matching queries: city + max_rent + preferred_move_in
CREATE INDEX IX_ApplicantProfiles_MatchingCriteria ON [ApplicantProfiles](city, max_rent_eur, preferred_move_in);
