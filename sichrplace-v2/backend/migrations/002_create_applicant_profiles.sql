-- Migration: Create ApplicantProfiles table
-- Date: 2026-02-11
-- Purpose: Store extended applicant profile data with gender, age, occupation, lifestyle, habits, personality, languages, preferences, and budget info

IF OBJECT_ID('[ApplicantProfiles]', 'U') IS NULL
BEGIN
  CREATE TABLE [ApplicantProfiles] (
    [user_id] UNIQUEIDENTIFIER NOT NULL PRIMARY KEY,
    [gender] NVARCHAR(20) NULL,
    [age] INT NULL,
    [occupation] NVARCHAR(100) NULL,
    [employment_status] NVARCHAR(50) NULL,
    [education_level] NVARCHAR(100) NULL,
    [lifestyle_tags] NVARCHAR(500) NULL,
    [habits_text] NVARCHAR(1000) NULL,
    [personality_text] NVARCHAR(1000) NULL,
    [speaks_languages] NVARCHAR(255) NULL,
    [preferred_gender_of_flatmates] NVARCHAR(50) NULL,
    [budget_min_eur] INT NULL,
    [budget_max_eur] INT NULL,
    [created_at] DATETIME2(7) NOT NULL DEFAULT GETUTCDATE(),
    [updated_at] DATETIME2(7) NOT NULL DEFAULT GETUTCDATE(),

    CONSTRAINT [FK_ApplicantProfiles_Users] FOREIGN KEY ([user_id])
      REFERENCES [Users]([id]) ON DELETE CASCADE,

    CONSTRAINT [UQ_ApplicantProfiles_user_id] UNIQUE ([user_id]),

    CONSTRAINT [CK_ApplicantProfiles_gender] CHECK (
      [gender] IS NULL OR [gender] IN ('male', 'female', 'non_binary', 'prefer_not_to_say')
    ),

    CONSTRAINT [CK_ApplicantProfiles_age] CHECK (
      [age] IS NULL OR ([age] >= 16 AND [age] <= 100)
    ),

    CONSTRAINT [CK_ApplicantProfiles_budget] CHECK (
      [budget_min_eur] IS NULL OR [budget_max_eur] IS NULL OR [budget_min_eur] <= [budget_max_eur]
    ),

    CONSTRAINT [CK_ApplicantProfiles_budget_range] CHECK (
      [budget_min_eur] IS NULL OR ([budget_min_eur] >= 0 AND [budget_min_eur] <= 10000)
    ),

    CONSTRAINT [CK_ApplicantProfiles_budget_max_range] CHECK (
      [budget_max_eur] IS NULL OR ([budget_max_eur] >= 0 AND [budget_max_eur] <= 10000)
    )
  );

  CREATE INDEX [IX_ApplicantProfiles_updated_at] ON [ApplicantProfiles]([updated_at]);
  CREATE INDEX [IX_ApplicantProfiles_created_at] ON [ApplicantProfiles]([created_at]);

  PRINT 'ApplicantProfiles table created successfully.';
END
ELSE
BEGIN
  PRINT 'ApplicantProfiles table already exists.';
END
