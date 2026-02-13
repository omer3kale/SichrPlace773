-- docs/sql/LANDLORDS-SCHEMA.sql
-- Landlord account and profile information for apartment listings
-- Schema-as-contract: This file is the source of truth for all landlord-related database fields
-- Deployed to MSSQL on the Omen before any code changes

-- ============================================
-- Landlords Table
-- ============================================
-- Stores landlord/property manager account information
-- One-to-one with Users table (one user can be one landlord)
-- Landlords manage multiple apartments via Apartments.landlord_id FK

CREATE TABLE [Landlords] (
  id UNIQUEIDENTIFIER PRIMARY KEY DEFAULT NEWID(),
  
  -- Foreign key: User identity (from authentication system)
  -- Note: Assumes Users(id) exists with UNIQUEIDENTIFIER PK
  -- Uncomment when Users table is confirmed:
  -- CONSTRAINT FK_Landlords_Users FOREIGN KEY (user_id) REFERENCES Users(id)
  user_id UNIQUEIDENTIFIER NOT NULL,
  
  -- Company/business name (optional)
  company_name NVARCHAR(200) NULL,
  
  -- Primary contact person name
  contact_name NVARCHAR(200) NULL,
  
  -- Contact email (required for notifications, communications)
  email NVARCHAR(255) NOT NULL,
  
  -- Contact phone number (optional)
  phone NVARCHAR(50) NULL,
  
  -- Primary city for landlord's operations
  city NVARCHAR(100) NULL,
  
  -- Audit timestamps
  created_at DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME(),
  updated_at DATETIME2 NULL
);

-- ============================================
-- Indexes
-- ============================================

-- Lookup landlord by user_id (required for authentication -> landlord profile)
CREATE UNIQUE INDEX IX_Landlords_UserId ON [Landlords](user_id);

-- Lookup by email (for communications, password resets)
CREATE INDEX IX_Landlords_Email ON [Landlords](email);

-- Query landlords by city (for listing/analytics)
CREATE INDEX IX_Landlords_City ON [Landlords](city);

-- ============================================
-- Notes
-- ============================================
-- 
-- Field Mapping:
-- - SQL (snake_case) → JavaScript (camelCase)
-- - id → id (exposed in LandlordSummary)
-- - user_id → (NOT exposed - internal only)
-- - company_name → companyName
-- - contact_name → contactName
-- - email → email
-- - phone → phone
-- - city → city
-- - created_at → (NOT exposed - internal only)
-- - updated_at → (NOT exposed - internal only)
--
-- LandlordSummary DTO (client-facing):
--   - id, companyName, contactName, email, phone, city
--   - Does NOT include: user_id, created_at, updated_at
--
-- Usage:
-- - Apartment detail pages show landlord info for tenant inquiries
-- - Landlord dashboard shows their own profile
-- - Viewing request workflows may show tenant info to landlord
-- - No financial data (bank account, tax ID, etc.) stored here yet
--
