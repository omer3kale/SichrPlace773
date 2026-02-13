-- Apartments table schema for MSSQL
-- This is the source of truth for apartment/listing data structure.
-- Column names follow snake_case convention (SQL standard).
-- JavaScript layer converts these to camelCase via dto.js coalesce() function.

CREATE TABLE dbo.apartments (
  -- Primary key and relations
  id UNIQUEIDENTIFIER PRIMARY KEY DEFAULT NEWID(),
  landlord_id UNIQUEIDENTIFIER NOT NULL,
  
  -- Core listing info
  title NVARCHAR(200) NOT NULL,
  description NVARCHAR(MAX) NULL,
  
  -- Location
  address_line NVARCHAR(255) NOT NULL,
  city NVARCHAR(100) NOT NULL,
  postal_code NVARCHAR(20) NOT NULL,
  latitude DECIMAL(10, 8) NULL,
  longitude DECIMAL(11, 8) NULL,
  
  -- Pricing and terms
  monthly_rent_eur INT NOT NULL,
  deposit_eur INT NULL,
  utilities_included BIT NOT NULL DEFAULT 0,
  wifi_included BIT NOT NULL DEFAULT 0,
  cleaning_included BIT NOT NULL DEFAULT 0,
  other_included NVARCHAR(MAX) NULL,
  
  -- Property details
  property_type NVARCHAR(50) NOT NULL DEFAULT 'apartment',
  size_sqm DECIMAL(6, 2) NULL,
  rooms DECIMAL(3, 1) NULL,
  single_beds INT NULL DEFAULT 0,
  double_beds INT NULL DEFAULT 0,
  
  -- Availability
  move_in_date DATE NULL,
  move_out_date DATE NULL,
  earliest_move_in DATE NULL,
  flexible_timeslot BIT NOT NULL DEFAULT 0,
  min_stay_days INT NULL DEFAULT 30,
  
  -- Features and amenities
  is_furnished BIT NOT NULL DEFAULT 0,
  pets_allowed BIT NOT NULL DEFAULT 0,
  accepts_exchange_offers BIT NOT NULL DEFAULT 0,
  
  has_balcony BIT NOT NULL DEFAULT 0,
  has_garden BIT NOT NULL DEFAULT 0,
  has_washing_machine BIT NOT NULL DEFAULT 0,
  has_dryer BIT NOT NULL DEFAULT 0,
  has_dishwasher BIT NOT NULL DEFAULT 0,
  has_tv BIT NOT NULL DEFAULT 0,
  has_lift BIT NOT NULL DEFAULT 0,
  has_kitchen BIT NOT NULL DEFAULT 1,
  has_air_con BIT NOT NULL DEFAULT 0,
  has_wifi BIT NOT NULL DEFAULT 0,
  has_heating BIT NOT NULL DEFAULT 0,
  has_private_bathroom BIT NOT NULL DEFAULT 0,
  wheelchair_accessible BIT NOT NULL DEFAULT 0,
  
  -- Status
  is_active BIT NOT NULL DEFAULT 1,
  status NVARCHAR(20) NOT NULL DEFAULT 'available',
  
  -- Audit trail
  created_at DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME(),
  updated_at DATETIME2 NULL,
  
  -- Index for common queries
  CONSTRAINT fk_apartments_landlord FOREIGN KEY (landlord_id)
    REFERENCES dbo.landlords(id) ON DELETE CASCADE
);

-- Indexes for performance
CREATE INDEX idx_apartments_city ON dbo.apartments(city);
CREATE INDEX idx_apartments_landlord_id ON dbo.apartments(landlord_id);
CREATE INDEX idx_apartments_is_active ON dbo.apartments(is_active);
CREATE INDEX idx_apartments_property_type ON dbo.apartments(property_type);
CREATE INDEX idx_apartments_monthly_rent ON dbo.apartments(monthly_rent_eur);
CREATE INDEX idx_apartments_move_in_date ON dbo.apartments(move_in_date);
CREATE INDEX idx_apartments_earliest_move_in ON dbo.apartments(earliest_move_in);
