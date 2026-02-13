-- VIEWING-REQUESTS-SCHEMA.sql
-- MSSQL table structure for viewing requests
-- This is the source of truth for the ViewingRequests domain
-- Field names are snake_case in the database, transformed to camelCase in JavaScript via dto.js

CREATE TABLE [ViewingRequests] (
    id UNIQUEIDENTIFIER PRIMARY KEY DEFAULT NEWID(),
    
    -- Foreign keys (relationships)
    apartment_id UNIQUEIDENTIFIER NOT NULL,
    requester_id UNIQUEIDENTIFIER NOT NULL,
    
    -- Core viewing request details
    preferred_date DATETIME2 NOT NULL,
    questions NVARCHAR(2000) NULL,
    
    -- Status tracking
    -- Workflow: pending → assigned → scheduled → completed (or cancelled, rejected, interested, not_interested, contracted)
    -- pending: Just created, awaiting landlord review
    -- assigned: Landlord assigned this viewing to a specific time slot
    -- scheduled: Both parties have confirmed the time
    -- completed: Viewing took place
    -- cancelled: Cancelled during process
    -- rejected: Landlord rejected the request
    -- interested: Tenant expressed interest (after viewing)
    -- not_interested: Tenant expressed no interest (after viewing)
    -- contracted: Contract signed after viewing
    status NVARCHAR(20) NOT NULL 
        CHECK (status IN ('pending', 'paid', 'assigned', 'scheduled', 'completed', 'cancelled', 'rejected', 'interested', 'not_interested', 'contracted')) 
        DEFAULT 'pending',
    
    -- Payment status tracking
    -- pending: Payment not yet made
    -- completed: Payment successfully processed
    -- failed: Payment attempt failed
    -- cancelled: Payment was cancelled
    -- refunded: Payment was refunded
    payment_status NVARCHAR(20) NOT NULL 
        CHECK (payment_status IN ('pending', 'completed', 'failed', 'cancelled', 'refunded')) 
        DEFAULT 'pending',
    
    -- Feedback from tenant after viewing
    feedback NVARCHAR(1000) NULL,
    
    -- Audit timestamps
    created_at DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME(),
    updated_at DATETIME2 NULL,
    
    -- Foreign key constraints
    CONSTRAINT FK_ViewingRequests_Apartments 
        FOREIGN KEY (apartment_id) REFERENCES [Apartments](id) ON DELETE CASCADE,
    CONSTRAINT FK_ViewingRequests_Users 
        FOREIGN KEY (requester_id) REFERENCES [Users](id) ON DELETE CASCADE
);

-- Indexes for common queries
CREATE INDEX IX_ViewingRequests_ApartmentId ON [ViewingRequests](apartment_id);
CREATE INDEX IX_ViewingRequests_RequesterId ON [ViewingRequests](requester_id);
CREATE INDEX IX_ViewingRequests_Status ON [ViewingRequests](status);
CREATE INDEX IX_ViewingRequests_PaymentStatus ON [ViewingRequests](payment_status);
CREATE INDEX IX_ViewingRequests_CreatedAt ON [ViewingRequests](created_at);
CREATE INDEX IX_ViewingRequests_ApartmentStatus ON [ViewingRequests](apartment_id, status);
CREATE INDEX IX_ViewingRequests_PreferredDate ON [ViewingRequests](preferred_date);

-- Composite index for common filtering patterns
CREATE INDEX IX_ViewingRequests_ApartmentDate ON [ViewingRequests](apartment_id, preferred_date);
