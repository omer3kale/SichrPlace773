# ApplicantProfiles Domain

**Schema File**: [docs/sql/APPLICANT-PROFILES-SCHEMA.sql](./sql/APPLICANT-PROFILES-SCHEMA.sql)

**Route File**: [backend/routes/applicantProfile.js](../backend/routes/applicantProfile.js)

**Matching Logic**: [backend/routes/matching.js](../backend/routes/matching.js)

**Tests**: [tests/applicantProfile.test.applicants-schema-contract.js](../tests/applicantProfile.test.applicants-schema-contract.js) - Schema contract tests

## Purpose

ApplicantProfiles stores tenant profile information used for:
- **Matching**: Computing compatibility scores between tenant preferences (ApplicantProfiles) and apartment listings (Apartments)
- **Viewing Workflows**: Providing tenant information to landlords when reviewing viewing requests
- **Profile Management**: Allowing tenants to maintain their preferences and lifestyle information

## Fields Mapped Between SQL and JavaScript

| SQL Field | JavaScript Field | Type | Purpose | Exposed in DTO? |
|-----------|------------------|------|---------|-----------------|
| id | (not exposed) | UNIQUEIDENTIFIER | Primary key | No |
| user_id | (not exposed) | UNIQUEIDENTIFIER | FK to Users (UNIQUE) | No |
| first_name | firstName | NVARCHAR(100) | Tenant first name | Yes |
| last_name | lastName | NVARCHAR(100) | Tenant last name | Yes |
| email | email | NVARCHAR(255) | Contact email | Yes |
| phone | phone | NVARCHAR(50) | Contact phone | Yes |
| city | city | NVARCHAR(100) | Current city/location | Yes |
| occupation | occupation | NVARCHAR(100) | Current job/role | Yes |
| employment_status | employmentStatus | NVARCHAR(20) | Employment category | Yes |
| net_income_eur | netIncomeEUR | INT | Monthly net income (EUR) | Yes |
| max_rent_eur | maxRentEUR | INT | Max monthly rent budget (EUR) | Yes |
| min_rooms | minRooms | DECIMAL(3,1) | Minimum required rooms | Yes |
| preferred_move_in | preferredMoveIn | DATE | Preferred move-in date | Yes |
| earliest_move_in | earliestMoveIn | DATE | Earliest possible move-in | Yes |
| has_pets | hasPets | BIT | Pet ownership flag | Yes |
| smokes | smokes | BIT | Smoking flag | Yes |
| allows_sharing | allowsSharing | BIT | Open to flatsharing flag | Yes |
| is_student | isStudent | BIT | Student status flag | Yes |
| notes | notes | NVARCHAR(1000) | Open-ended profile notes | Yes* |
| created_at | (not exposed) | DATETIME2 | Row creation time | No |
| updated_at | (not exposed) | DATETIME2 | Row update time | No |

*Notes field is truncated to 200 characters in public profile endpoint (GET /api/applicant/profile/public)

## Valid Employment_Status Values (per schema CHECK constraint)

| Employment Status | Meaning |
|---|---|
| student | Currently enrolled in education |
| working | Employed full-time |
| self_employed | Self-employed / freelance |
| unemployed | Currently not employed |
| retired | Retired |

## Schema Contract Tests

Test suite: `tests/applicantProfile.test.applicants-schema-contract.js`

Tests verify:
- `toApplicantProfileDTO()` correctly transforms SQL snake_case fields to camelCase
- BIT fields (has_pets, smokes, allows_sharing, is_student) are converted from 0/1 to true/false
- Internal fields (id, user_id, created_at, updated_at) are NOT exposed in DTO
- Notes field respects 1000 character limit (NVARCHAR(1000))
- Numeric fields (net_income_eur, max_rent_eur) must be positive integers or null
- All required fields from APPLICANT-PROFILES-SCHEMA.sql are present in ApplicantProfileRow typedef

Run with:
```bash
npm test -- tests/applicantProfile.test.applicants-schema-contract.js
```

## Matching and Comparison Logic

ApplicantProfiles fields are used in matching.js to compute compatibility scores:

| Tenant (ApplicantProfiles) | ↔ | Apartment (Apartments) |
|---|---|---|
| max_rent_eur | ↔ | monthly_rent_eur (budget compatibility) |
| min_rooms | ↔ | rooms (space requirement) |
| preferred_move_in | ↔ | move_in_date (timing alignment) |
| has_pets | ↔ | pets_allowed (pet policy) |
| smokes | ↔ | (no direct mapping - smoke-free preference noted) |
| allows_sharing | ↔ | (no direct mapping - flatshare preference noted) |
| is_student | ↔ | (no direct mapping - student status noted) |
| city | ↔ | city (location preference) |

## Endpoints

**GET /api/applicant/profile** - Authenticated tenant's full profile
- Returns complete ApplicantProfileDTO with all fields
- Internal fields excluded (id, user_id, timestamps)

**PUT /api/applicant/profile** - Update authenticated tenant's profile
- Accepts updates to all user-editable fields
- Validates constraints: employment_status enum, notes ≤ 1000 chars, numeric ranges
- Returns updated ApplicantProfileDTO

**GET /api/applicant/profile/public** - Public profile snippet
- Returns limited fields: firstName, lastName, occupation, city, notes (truncated to 200 chars)
- Used in viewing workflows to show tenant information to landlords
- Does NOT expose contact info or financial data
