-- docs/SCHEMA-CONTRACT.md
# Schema Contract: SQL Fields Align with Code

This document defines the schema contract between MSSQL tables and JavaScript code, ensuring field names and types remain consistent throughout the application.

## Source of Truth

**Primary Source**: [docs/sql/APARTMENTS-SCHEMA.sql](./sql/APARTMENTS-SCHEMA.sql)

This file defines the exact MSSQL CREATE TABLE statements that should be executed on the Omen Windows machine. All field names, types, constraints, and indexes are defined here.

## Field Naming Convention

- **SQL (MSSQL)**: snake_case (e.g., `address_line`, `monthly_rent_eur`, `move_in_date`)
- **JavaScript**: camelCase (e.g., `addressLine`, `monthlyRentEUR`, `moveInDate`)
- **Transformation**: The `backend/lib/dto.js` coalesce() function handles conversion from SQL rows to JavaScript objects

## Key Files Involved

### 1. SQL Schema Definition
- **File**: [docs/sql/APARTMENTS-SCHEMA.sql](./sql/APARTMENTS-SCHEMA.sql)
- **Contents**: MSSQL CREATE TABLE statements for apartments and related tables
- **Purpose**: Single source of truth for database structure

### 2. TypeScript/JSDoc Type Definitions
- **File**: [backend/lib/dto.js](../backend/lib/dto.js)
- **Defines**:
  - `RawApartmentRow`: Raw row from MSSQL, supporting both snake_case and camelCase
  - `SearchResultDTO`: Transformed apartment object returned to clients
  - All fields explicitly listed with documentation
- **Purpose**: Document expected fields and their types

### 3. Route Definitions
- **File**: [backend/routes/apartments.js](../backend/routes/apartments.js)
- **Uses**: `ApartmentRow` (alias for RawApartmentRow) and `ApartmentListing` (alias for SearchResultDTO)
- **Purpose**: Type hints for route handlers

### 4. Schema Contract Tests
- **File**: [tests/apartments.test.js](../tests/apartments.test.js) - "Schema contract" suite
- **Tests**:
  - Verifies SearchResultDTO has all expected fields from APARTMENTS-SCHEMA.sql
  - Verifies sensitive fields (landlord_id, is_active, created_at, updated_at) are never exposed in DTOs
  - Tests SQL-to-DTO mapping with mock data
- **Purpose**: Prevents field name typos and ensures DTO consistency

## Fields Mapped Between SQL and JavaScript

### Core Identity and Relations
```
SQL              JavaScript       Type
id               id               UNIQUEIDENTIFIER -> string
landlord_id      (not exposed)    UNIQUEIDENTIFIER -> string (internal)
```

### Listing Info
```
SQL              JavaScript       Type               Notes
title            title            NVARCHAR(200)      Required in SQL
description      description      NVARCHAR(MAX)      Optional
```

### Location
```
SQL              JavaScript       Type
address_line     addressLine      NVARCHAR(255)
city             city             NVARCHAR(100)
postal_code      postalCode       NVARCHAR(20)
latitude         latitude         DECIMAL(10,8)
longitude        longitude        DECIMAL(11,8)
```

### Pricing
```
SQL              JavaScript       Type
monthly_rent_eur monthlyRentEUR   INT (EUR)
deposit_eur      depositEUR       INT (EUR) - optional
utilities_included utilitiesIncluded BIT
wifi_included    wifiIncluded     BIT
cleaning_included cleaningIncluded BIT
other_included   otherIncluded    NVARCHAR(MAX)
```

### Property Details
```
SQL              JavaScript       Type
property_type    propertyType     NVARCHAR(50)
size_sqm         sizeSqm          DECIMAL(6,2)
rooms            rooms            DECIMAL(3,1)
single_beds      singleBeds       INT
double_beds      doubleBeds       INT
```

### Availability
```
SQL              JavaScript       Type
move_in_date     moveInDate       DATE
move_out_date    moveOutDate      DATE
earliest_move_in earliestMoveIn   DATE
available_from   availableFrom    (computed)
flexible_timeslot flexibleTimeslot BIT
min_stay_days    minStayDays      INT
```

### Amenities and Features
```
SQL                    JavaScript             Type
is_furnished           furnished              BIT
pets_allowed           petsAllowed            BIT
accepts_exchange_offers isExchangeOffer       BIT
has_balcony           amenities.balcony       BIT
has_garden            amenities.garden        BIT
has_washing_machine   amenities.washingMachine BIT
has_dryer             amenities.dryer         BIT
has_dishwasher        amenities.dishwasher    BIT
has_tv                amenities.tv            BIT
has_lift              amenities.lift          BIT
has_kitchen           amenities.kitchen       BIT
has_air_con           amenities.airCon        BIT
has_wifi              amenities.wifi          BIT
has_heating           amenities.heating       BIT
has_private_bathroom  amenities.privateBathroom BIT
wheelchair_accessible amenities.wheelchairAccessible BIT
```

### Status and Audit (Not Exposed in DTO)
```
SQL              JavaScript       Type
is_active        (not exposed)    BIT - internal only
status           (not exposed)    NVARCHAR(20) - internal only
created_at       (not exposed)    DATETIME2 - internal only
updated_at       (not exposed)    DATETIME2 - internal only
```

## Testing the Contract

Run schema contract tests (does not require database):
```bash
npm test -- tests/apartments.test.js --testNamePattern="Schema contract"
```

Expected output:
```
Schema contract: SQL fields align with DTO mapping
  ✓ SearchResultDTO has correct fields per APARTMENTS-SCHEMA.sql
  ✓ DTO correctly ignores internal/sensitive fields from SQL row
```

## ViewingRequests Domain

**Schema File**: [docs/sql/VIEWING-REQUESTS-SCHEMA.sql](./sql/VIEWING-REQUESTS-SCHEMA.sql)

**Route File**: [backend/routes/viewingRequest.js](../backend/routes/viewingRequest.js)

**Tests**: [tests/viewingRequests.test.js](../tests/viewingRequests.test.js) - "Schema contract" suite

### Fields Mapped Between SQL and JavaScript

```
SQL Field              JavaScript Field    Type                    Purpose
─────────────────────────────────────────────────────────────────────────────
id                    id                  UNIQUEIDENTIFIER        Primary key
apartment_id          apartment_id        UNIQUEIDENTIFIER        FK to Apartments
requester_id          requester_id        UNIQUEIDENTIFIER        FK to Users  
preferred_date        preferred_date      DATETIME2               Viewing date
questions             questions           NVARCHAR(2000)          Optional questions
status                status              NVARCHAR(20)            Request status
payment_status        payment_status      NVARCHAR(20)            Payment status
feedback              feedback            NVARCHAR(1000)          Optional feedback
created_at            created_at          DATETIME2               Row creation time
updated_at            updated_at          DATETIME2               Row update time
```

### Valid Status Values (per schema CHECK constraint)

```
Status Value      Meaning
─────────────────────────────────────────────
pending          Just created, awaiting landlord review
assigned         Landlord assigned specific time slot
scheduled        Both parties confirmed the time
completed        Viewing took place
cancelled        Cancelled during process
rejected         Landlord rejected the request
interested       Tenant expressed interest (post-viewing)
not_interested   Tenant expressed no interest (post-viewing)
contracted       Contract signed after viewing
paid             Successfully paid
```

### Valid Payment_Status Values (per schema CHECK constraint)

```
Payment Status    Meaning
──────────────────────────
pending          Payment not yet made
completed        Payment successfully processed
failed           Payment attempt failed
cancelled        Payment was cancelled
refunded         Payment was refunded
```

### Schema Contract Tests for ViewingRequests

Test suite: `tests/viewingRequests.test.js` → "Schema contract"

Tests verify:
- All valid `status` values are supported (pending, paid, assigned, scheduled, completed, cancelled, rejected, interested, not_interested, contracted)
- All valid `payment_status` values are supported (pending, completed, failed, cancelled, refunded)
- Feedback field respects 1000 character limit (NVARCHAR(1000))
- All required fields from VIEWING-REQUESTS-SCHEMA.sql are present in ViewingRequestRow typedef

Run with:
```bash
npm test -- tests/viewingRequests.test.js --testNamePattern="Schema contract"
```

## Adding New Fields

When adding new fields to any table:

1. **Update SQL Schema**: Add the column to [docs/sql/APARTMENTS-SCHEMA.sql](./sql/APARTMENTS-SCHEMA.sql)
2. **Update RawApartmentRow**: Add both snake_case and camelCase variants to the typedef in [backend/lib/dto.js](../backend/lib/dto.js)
3. **Update SearchResultDTO**: Add the field to the output typedef if it should be exposed to clients
4. **Update toSearchResultDTO()**: Add mapping logic using coalesce() for the field
5. **Update Tests**: Add assertions in the schema contract test to verify the new field is present and correctly mapped

## Known Constraints

- `coalesce()` preserves falsy values (0, false) - they are NOT converted to null
- Field names are case-sensitive in SQL; the DTO transformation ensures camelCase output
- Sensitive fields (landlord_id, timestamps, status flags) are explicitly excluded from SearchResultDTO
- All boolean fields in SQL (BIT) can be 0, 1, true, or false in JavaScript - coalesce() preserves the original value

## Landlords Domain

**Schema File**: [docs/sql/LANDLORDS-SCHEMA.sql](./sql/LANDLORDS-SCHEMA.sql)

**Route File**: [backend/routes/apartments.js](../backend/routes/apartments.js) - Includes `LandlordSummary` typedef and `toLandlordSummary()` transformation

**Tests**: [tests/landlords.schema-contract.test.js](../tests/landlords.schema-contract.test.js) - Schema contract tests (DB-free)

### Purpose

Landlords stores property owner/manager account and profile information. One landlord can own/manage multiple apartments (1:N relationship via Apartments.landlord_id FK).

### Fields Mapped Between SQL and JavaScript

| SQL Field | JavaScript Field | Type | Purpose | Exposed in DTO? |
|-----------|------------------|------|---------|------------------|
| id | id | UNIQUEIDENTIFIER | Primary key | Yes |
| user_id | (not exposed) | UNIQUEIDENTIFIER | FK to Users (internal) | No |
| company_name | companyName | NVARCHAR(200) | Business/company name | Yes |
| contact_name | contactName | NVARCHAR(200) | Primary contact person | Yes |
| email | email | NVARCHAR(255) | Contact email (required) | Yes |
| phone | phone | NVARCHAR(50) | Contact phone | Yes |
| city | city | NVARCHAR(100) | Primary city of operations | Yes |
| created_at | (not exposed) | DATETIME2 | Row creation time | No |
| updated_at | (not exposed) | DATETIME2 | Row update time | No |

### LandlordSummary DTO

**Definition**: Exposed landlord information for clients

```javascript
/**
 * @typedef {Object} LandlordSummary
 * @property {string} id - Landlord GUID (PK)
 * @property {string | null} companyName
 * @property {string | null} contactName
 * @property {string} email - Always required
 * @property {string | null} phone
 * @property {string | null} city
 */
```

**Includes**: id, companyName, contactName, email, phone, city (6 fields)

**Excludes**: user_id, created_at, updated_at (internal/sensitive)

### Schema Contract Tests

Test suite: `tests/landlords.schema-contract.test.js`

Tests verify:
- `toLandlordSummary()` correctly transforms SQL snake_case to camelCase
- Internal fields (user_id, created_at, updated_at) are NOT exposed
- Email is always present (required field)
- Optional fields (companyName, contactName, phone, city) can be null
- All 6 exposed fields are present in LandlordSummary
- Landlord info can be safely included in apartment detail responses

Run with:
```bash
npm test -- tests/landlords.schema-contract.test.js
```

### Usage in APIs

**Apartment Detail (future endpoint)**:
- Returns apartment listing plus landlord: `{ apartment: {...}, landlord: LandlordSummary }`
- Tenants see landlord contact info for inquiries

**Landlord Dashboard (future endpoints)**:
- Landlord can view/update their own profile
- List their own apartments with statistics

**Viewing Request Workflows**:
- Landlord receives notifications to view incoming viewing requests
- Tenant sees landlord info when contacting about viewings
