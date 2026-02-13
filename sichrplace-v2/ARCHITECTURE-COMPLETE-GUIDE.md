# SichrPlace: Complete Frontend-API-Database Architecture Guide

## Overview

This guide provides a complete visual and textual mapping of the SichrPlace apartment rental platform's architecture. It shows how frontend HTML pages connect to backend API endpoints, which in turn interact with MSSQL database tables.

**Three-Layer Architecture**:
```
🏠 Frontend (HTML Pages)
        ↓
🔐 API Layer (Express.js Routes)
        ↓
💾 Database (MSSQL Tables & Fields)
```

---

## Diagrams Included

### 1. **Entity Relationship Diagram (ERD)**
**File**: Diagram included in main documentation

**Purpose**: Shows the complete relationships between:
- Frontend pages (grouped by feature)
- API endpoints (organized by domain)
- Database tables (with key fields)

**How to Read**:
- Left side: Frontend HTML pages (colored by feature group)
- Middle: API routes and endpoints
- Right side: MSSQL database tables and their fields
- Arrows labeled with relationship types (CRUD operations, foreign keys, queries)

**Use Case**: Quick visual understanding of which page talks to which API and database table.

---

### 2. **Data Flow Sequence Diagram**
**File**: Diagram included in documentation

**Purpose**: Shows the step-by-step flow of data through the system for specific user scenarios:
1. Authentication (login, token generation)
2. Apartment search (filtering, results)
3. Viewing request creation (transaction with notifications)
4. Message sending (notification triggers)
5. Notification queries (with index optimization)
6. Favorites management (UNIQUE constraint enforcement)

**How to Read**:
- Vertical lifelines represent system actors (User, Frontend, API, Database)
- Horizontal arrows show data movement in sequence
- Labeled boxes show actual SQL queries and HTTP methods
- Return arrows show response data flowing back

**Use Case**: Understanding detailed data transformations and query optimization patterns.

---

### 3. **Page Navigation Flow**
**File**: Diagram showing complete user journeys

**Purpose**: Demonstrates:
- User journey from landing page through complete workflows
- Role-based access (Tenant, Landlord, Admin)
- API calls made on each page transition
- Feature interactions (e.g., favorites → viewing requests → chat)

**How to Read**:
- Start node: Initial landing page
- Diamond nodes: Decision points (role selection)
- Rectangular nodes: HTML pages with API endpoints listed
- Arrows: User actions/page transitions
- Color coding: Authentication (orange), Tenant features (green), Landlord features (yellow), Admin features (pink), Messaging (blue)

**Use Case**: Understanding complete user workflows and feature dependencies.

---

### 4. **API Endpoint Organization**
**File**: Diagram showing endpoint hierarchy

**Purpose**: Shows:
- All 11+ API endpoint groups
- Available methods for each endpoint (GET, POST, PUT, DELETE)
- Logical grouping by domain

**How to Read**:
- Central blue node: Base API endpoint
- Outer nodes: Domain-specific endpoint groups (one per color)
- Inner nodes: Specific HTTP endpoints under each group

**Use Case**: Quick reference for understanding API structure and finding specific endpoints.

---

## Complete Mapping Tables

### Frontend Pages by Category

| Category | HTML Files | Primary API Calls | Database Tables |
|----------|------------|------------------|-----------------|
| **Authentication** | login.html, register.html, verify-email.html, forgot-password.html, reset-password.html | POST /auth/*, POST /auth/verify-email | Users |
| **Apartment Discovery** | apartments-listing.html, advanced-search.html, marketplace.html, property-map.html | GET /apartments, GET /advanced-search | Apartments (with city, price, rooms indexes) |
| **Apartment Details** | offer.html | GET /apartments/:id, GET /reviews | Apartments, Reviews, Landlords, Users |
| **Viewing Requests** | viewing-request.html, viewing-requests-dashboard.html | POST /viewing-requests, GET /viewing-requests, PUT /viewing-requests/:id/status | ViewingRequests, Notifications (trigger) |
| **Messaging** | chat.html, chat-new.html | GET /messages/conversations, POST /messages, GET /messages/:userId, POST /messages/:id/read | Messages, Notifications (trigger) |
| **Favorites** | apartments-listing.html (button) | POST /favorites, DELETE /favorites/:id, GET /favorites | Favorites (UNIQUE constraint) |
| **Notifications** | All dashboards (bell icon) | GET /notifications, POST /notifications/:id/read, POST /notifications/read-all | Notifications (indexed for unread/type queries) |
| **User Dashboards** | applicant-dashboard.html, landlord-dashboard.html, landlord-extended.html, admin-dashboard.html | GET /user/profile, PUT /user/*, GET /admin/* | Users, ApplicantProfiles, Landlords, Apartments, ViewingRequests |
| **User Settings** | privacy-settings.html, email-management.html | PUT /user/profile, PUT /user/email | Users, ApplicantProfiles |
| **Property Management** | add-property.html | POST /apartments, GET /apartments (landlord's) | Apartments |
| **Payments** | paypal-checkout.html | POST /payment/process, POST /payment/webhook | Payments, Notifications (trigger) |
| **Help/Info** | privacy-policy.html, terms-of-service.html | GET (static pages) | - |

---

## API Endpoint Reference

### Complete Endpoint List with Field Mappings

#### 🔐 /api/auth
**Purpose**: User authentication and account management

```javascript
POST /auth/register
├─ Input: firstName, lastName, email, phone, username, password, role, terms
├─ Stores: Users table (all fields)
└─ Returns: JWT token, user object

POST /auth/login
├─ Input: email, password
├─ Queries: Users table (email, password_hash, role)
└─ Returns: JWT token, user object

POST /auth/verify-email
├─ Input: email, verificationCode
├─ Updates: Users.isVerified = 1
└─ Returns: success status

POST /auth/forgot-password
├─ Input: email
├─ Sends: Email with reset link
└─ Returns: success status

POST /auth/reset-password
├─ Input: resetToken, newPassword
├─ Updates: Users.password_hash
└─ Returns: success status
```

#### 🏢 /api/apartments
**Purpose**: Apartment management (CRUD)

```javascript
GET /
├─ Query params: city, minPrice, maxPrice, minRooms, maxRooms, furnished, petFriendly, limit, offset
├─ Database: SELECT * FROM Apartments WHERE ... (indexes: city, price, rooms, furnished)
└─ Fields returned: id, landlord_id, title, price, rooms, city, furnished, pet_friendly, images, created_at

GET /:id
├─ Database: JOIN Apartments, Landlords, Users, Reviews
└─ Returns: Full apartment details + landlord info + reviews + avg_rating

POST /
├─ Input: title, description, address, city, price, rooms, furnished, petFriendly, amenities, images
├─ Auth: Landlord only
├─ Stores: Apartments table (all fields)
└─ Returns: New apartment object

PUT /:id
├─ Input: May update any apartment fields
├─ Auth: Landlord owner only
├─ Updates: Apartments table
└─ Returns: Updated apartment

DELETE /:id
├─ Auth: Landlord owner or Admin
├─ Deletes: Apartments record (cascades to Favorites, ViewingRequests, Reviews)
└─ Returns: success status
```

#### 📅 /api/viewing-requests
**Purpose**: Manage viewing appointment requests

```javascript
GET /
├─ Query params: limit, offset, (optional) status, user_id
├─ Returns: List of viewing requests (filtered by applicant_id or landlord_id based on user role)
└─ Database joins: ViewingRequests, Apartments, Users via indexes

POST /
├─ Input: apartment_id, viewing_date, notes
├─ Stores: ViewingRequests (applicant_id, apartment_id, landlord_id auto-populated)
├─ Triggers: INSERT Notifications for landlord (type: 'viewing_request')
└─ Returns: New viewing request object

PUT /:id/status
├─ Input: status (approved, rejected, completed)
├─ Auth: Landlord owner only
├─ Updates: ViewingRequests.status
├─ Triggers: INSERT Notifications to applicant (status change notification)
└─ Returns: Updated viewing request
```

#### 💬 /api/messages
**Purpose**: User-to-user messaging

```javascript
GET /conversations
├─ Database: Distinct conversations for current user (uses index: recipient_id, is_read, created_at DESC)
└─ Returns: [{conversation_user_id, last_message, last_message_date, user_name}, ...]

GET /:conversationUserId
├─ Query params: limit, offset
├─ Database: Messages WHERE (sender_id=$userId AND recipient_id=:conversationUserId) OR (sender_id=:conversationUserId AND recipient_id=$userId)
├─ Index used: (recipient_id, sender_id, created_at DESC) for thread lookup
└─ Returns: Thread message history paginated

POST /
├─ Input: recipient_id, content, apartment_id (optional)
├─ Stores: Messages table
├─ Triggers: INSERT Notifications to recipient (type: 'message')
└─ Returns: New message object

POST /:id/read
├─ Updates: Messages.is_read = 1
├─ Auth: Recipient only
└─ Returns: success status
```

#### ❤️ /api/favorites
**Purpose**: Save apartments for later

```javascript
GET /
├─ Query params: limit, offset
├─ Database: SELECT a.* FROM Favorites f JOIN Apartments a ON f.apartment_id = a.id WHERE f.user_id = $ ORDER BY f.created_at DESC
├─ Index used: (user_id, created_at DESC)
└─ Returns: Array of favorited apartments (with DTO fields only)

POST /
├─ Input: apartment_id
├─ Constraint: UNIQUE(user_id, apartment_id) prevents duplicates
├─ Stores: Favorites table
└─ Returns: New favorite object

DELETE /:apartmentId
├─ Auth: User who favorited
├─ Deletes: Favorites record
└─ Returns: success status
```

#### 🔔 /api/notifications
**Purpose**: User notification management

```javascript
GET /
├─ Query params: filter (all|unread), type (optional), limit, offset
├─ Database: Optimized indexes:
│  ├─ Index 1: (user_id, is_read, created_at DESC) for unread queries
│  └─ Index 2: (user_id, type, created_at DESC) for type filtering
└─ Returns: Array of notifications sorted by creation date

POST /:id/read
├─ Updates: Notifications.is_read = 1
├─ Auth: User who received notification
└─ Returns: success status

POST /read-all
├─ Updates: Notifications.is_read = 1 WHERE user_id=$ AND is_read=0
├─ Bulk update operation
└─ Returns: Count of notifications marked as read
```

#### 👤 /api/user
**Purpose**: User profile and preferences

```javascript
GET /profile
├─ Database: SELECT * FROM Users u LEFT JOIN ApplicantProfiles ap ON ap.user_id = u.id LEFT JOIN Landlords l ON l.user_id = u.id WHERE u.id = $
└─ Returns: Complete user profile with role-specific data

PUT /profile
├─ Input: firstName, lastName, phone, profileImage, (role-specific fields)
├─ Updates: Users and (ApplicantProfiles OR Landlords) based on role
└─ Returns: Updated profile object

PUT /preferences
├─ Input: Various user preference settings
├─ Updates: ApplicantProfiles.preferences (JSON field)
└─ Returns: Updated preferences

PUT /email
├─ Input: newEmail
├─ Updates: Users.email (with duplicate check)
├─ Triggers: Verification email sent
└─ Returns: success status
```

#### ⭐ /api/reviews
**Purpose**: Apartment ratings and reviews

```javascript
GET /:apartmentId
├─ Database: SELECT r.*, u.firstName, u.lastName FROM Reviews r JOIN Users u WHERE r.apartment_id = :apartmentId
└─ Returns: Array of reviews with reviewer names

POST /:apartmentId
├─ Input: rating (1-5), comment
├─ Auth: Tenant only
├─ Stores: Reviews table
├─ Updates: Apartments.avg_rating (recalculated)
└─ Returns: New review object

DELETE /:id
├─ Auth: Reviewer or Admin
├─ Deletes: Reviews record
├─ Updates: Apartments.avg_rating (recalculated)
└─ Returns: success status
```

#### 💳 /api/payment
**Purpose**: Payment processing and tracking

```javascript
POST /process
├─ Input: amount, currency, type (listing_fee, service_fee), description
├─ Stores: Payments table with status='pending'
├─ Integrates: PayPal API for actual transaction
└─ Returns: Payment object with paypal_id and status

POST /webhook
├─ Input: PayPal webhook payload (automatically received)
├─ Updates: Payments table (status='completed' or 'failed')
├─ Triggers: INSERT Notifications (type: 'payment')
└─ Returns: success status

GET /status/:id
├─ Database: SELECT * FROM Payments WHERE id = :id
└─ Returns: Current payment status and details
```

#### 🔑 /api/admin
**Purpose**: Administrative operations (Admin role only)

```javascript
GET /users
├─ Query params: limit, offset, role (optional), verified (optional)
├─ Database: SELECT * FROM Users [WHERE role=? AND isVerified=?]
└─ Returns: Array of user records with full details

GET /apartments
├─ Query params: limit, offset, verified (optional)
├─ Database: SELECT * FROM Apartments [WHERE verified=?] with landlord JOINs
└─ Returns: Array of apartment records

POST /apartments/:id/verify
├─ Updates: Apartments.verified = 1
└─ Returns: success status

DELETE /users/:id
├─ Deletes: Users record (cascades to all user-related data via FK)
└─ Returns: success status

GET /analytics
├─ Database: Complex aggregation queries across ViewingRequests, Payments, Apartments, Users
└─ Returns: System-wide statistics
```

#### 🔍 /api/advanced-search
**Purpose**: Complex apartment filtering

```javascript
GET /filtered
├─ Query params: city, minPrice, maxPrice, rooms, furnished, petFriendly, amenities[], limit, offset
├─ Database: SELECT * FROM Apartments WHERE city IN [] AND price BETWEEN [] AND rooms IN [] ... (multiple indexes)
└─ Returns: Filtered apartment list

GET /by-criteria
├─ Query params: Custom criteria combining multiple filters
├─ Database: Dynamic WHERE clause construction
└─ Returns: Filtered results

GET /by-location
├─ Database: Geospatial queries (if coordinates available)
└─ Returns: Apartments sorted by distance
```

---

## Database Tables Complete Reference

### Table: Users
**Purpose**: Core user accounts for all roles

| Field | Type | Key | Notes |
|-------|------|-----|-------|
| id | UNIQUEIDENTIFIER | PK | UUID, auto-generated |
| email | NVARCHAR(255) | UNIQUE | Unique per user |
| password_hash | NVARCHAR(255) | - | bcrypt hashed |
| firstName | NVARCHAR(100) | - | Required |
| lastName | NVARCHAR(100) | - | Required |
| phone | NVARCHAR(20) | - | Optional |
| role | NVARCHAR(20) | - | tenant, landlord, admin |
| isVerified | BIT | - | Email verification status |
| profileImage | NVARCHAR(MAX) | - | Image URL or base64 |
| created_at | DATETIME2 | - | SYSUTCDATETIME() |
| updated_at | DATETIME2 | - | Nullable |

**Indexes**:
- PK: id
- UNIQUE: email
- Regular: role (for role-based queries)

---

### Table: Apartments
**Purpose**: Apartment listings

| Field | Type | Key | Notes |
|-------|------|-----|-------|
| id | UNIQUEIDENTIFIER | PK | UUID |
| landlord_id | UNIQUEIDENTIFIER | FK → Users | Owner of listing |
| title | NVARCHAR(200) | - | Apartment name |
| description | NVARCHAR(MAX) | - | Full description |
| address | NVARCHAR(255) | - | Street address |
| city | NVARCHAR(100) | - | City name for filtering |
| postalCode | NVARCHAR(10) | - | Postal code |
| country | NVARCHAR(100) | - | Country |
| price | DECIMAL(10,2) | - | Monthly rent |
| rooms | INT | - | Number of rooms |
| bathrooms | DECIMAL(3,1) | - | Number of bathrooms |
| squareMeters | DECIMAL(10,2) | - | Living space |
| furnished | BIT | - | Furniture included |
| pet_friendly | BIT | - | Pets allowed |
| images | NVARCHAR(MAX) | - | JSON array of URLs |
| amenities | NVARCHAR(MAX) | - | JSON array (gym, parking, etc.) |
| available_from | DATE | - | Move-in date |
| verified | BIT | - | Admin verification status |
| avg_rating | DECIMAL(3,2) | - | Calculated from Reviews |
| created_at | DATETIME2 | - | SYSUTCDATETIME() |
| updated_at | DATETIME2 | - | Nullable |

**Indexes**:
- PK: id
- Regular: landlord_id, city, price, rooms, furnished, pet_friendly
- Compound: (city, price), (landlord_id, created_at DESC)

---

### Table: ViewingRequests
**Purpose**: Viewing appointment requests

| Field | Type | Key | Notes |
|-------|------|-----|-------|
| id | UNIQUEIDENTIFIER | PK | UUID |
| applicant_id | UNIQUEIDENTIFIER | FK → Users | Tenant requesting viewing |
| apartment_id | UNIQUEIDENTIFIER | FK → Apartments | Target apartment |
| landlord_id | UNIQUEIDENTIFIER | FK → Users | Apartment owner |
| viewing_date | DATETIME2 | - | Requested time |
| status | NVARCHAR(20) | - | pending, approved, rejected, completed |
| notes | NVARCHAR(MAX) | - | Optional additional notes |
| created_at | DATETIME2 | - | SYSUTCDATETIME() |
| updated_at | DATETIME2 | - | Nullable |

**Indexes**:
- PK: id
- Regular: applicant_id, apartment_id, landlord_id, status
- Compound: (landlord_id, viewing_date DESC)

---

### Table: ApplicantProfiles
**Purpose**: Tenant preference and financial data

| Field | Type | Key | Notes |
|-------|------|-----|-------|
| id | UNIQUEIDENTIFIER | PK | UUID |
| user_id | UNIQUEIDENTIFIER | FK → Users (UNIQUE) | Tenant user |
| employment_status | NVARCHAR(50) | - | employed, self-employed, student |
| monthly_income | DECIMAL(10,2) | - | Income for screening |
| desired_price_range | NVARCHAR(50) | - | Budget (e.g., "800-1500") |
| desired_rooms | INT | - | Preferred room count |
| move_in_date | DATE | - | When can move |
| occupation | NVARCHAR(100) | - | Job title |
| preferences | NVARCHAR(MAX) | - | JSON array of preferences |
| created_at | DATETIME2 | - | SYSUTCDATETIME() |
| updated_at | DATETIME2 | - | Nullable |

**Indexes**:
- PK: id
- UNIQUE: user_id
- Regular: employment_status

---

### Table: Landlords
**Purpose**: Landlord business information

| Field | Type | Key | Notes |
|-------|------|-----|-------|
| id | UNIQUEIDENTIFIER | PK | UUID |
| user_id | UNIQUEIDENTIFIER | FK → Users (UNIQUE) | landlord user |
| company_name | NVARCHAR(255) | - | Business name (optional) |
| tax_id | NVARCHAR(50) | - | Tax identification |
| bank_account | NVARCHAR(255) | - | Encrypted payment details |
| verified | BIT | - | Admin verification |
| created_at | DATETIME2 | - | SYSUTCDATETIME() |
| updated_at | DATETIME2 | - | Nullable |

**Indexes**:
- PK: id
- UNIQUE: user_id
- Regular: verified

---

### Table: Favorites
**Purpose**: Saved apartment preferences (Phase 5B)

| Field | Type | Key | Notes |
|-------|------|-----|-------|
| id | UNIQUEIDENTIFIER | PK | UUID |
| user_id | UNIQUEIDENTIFIER | FK → Users | Tenant |
| apartment_id | UNIQUEIDENTIFIER | FK → Apartments | Favorited apartment |
| created_at | DATETIME2 | - | SYSUTCDATETIME() |

**Constraints**:
- UNIQUE(user_id, apartment_id) - Prevents duplicate favorites

**Indexes**:
- PK: id
- Regular: user_id
- Compound: (user_id, created_at DESC)

---

### Table: Notifications
**Purpose**: User event notifications (Phase 5B)

| Field | Type | Key | Notes |
|-------|------|-----|-------|
| id | UNIQUEIDENTIFIER | PK | UUID |
| user_id | UNIQUEIDENTIFIER | FK → Users | Recipient |
| type | NVARCHAR(50) | - | viewing_request, message, favorite_apartment, status_change, payment, listing_expiring |
| title | NVARCHAR(200) | - | Short title |
| message | NVARCHAR(1000) | - | Message body |
| link_url | NVARCHAR(500) | - | Optional action link |
| is_read | BIT | - | Read status (0/1 or false/true in DTO) |
| created_at | DATETIME2 | - | SYSUTCDATETIME() |

**Indexes**:
- PK: id
- Compound: (user_id, is_read, created_at DESC) - Unread queries
- Compound: (user_id, type, created_at DESC) - Type filtering

---

### Table: Messages
**Purpose**: User-to-user messaging (Phase 5B)

| Field | Type | Key | Notes |
|-------|------|-----|-------|
| id | UNIQUEIDENTIFIER | PK | UUID |
| sender_id | UNIQUEIDENTIFIER | FK → Users | Message author |
| recipient_id | UNIQUEIDENTIFIER | FK → Users | Message receiver |
| apartment_id | UNIQUEIDENTIFIER | FK → Apartments (nullable) | Optional context |
| content | NVARCHAR(2000) | - | Message body |
| is_read | BIT | - | Read status |
| created_at | DATETIME2 | - | SYSUTCDATETIME() |
| updated_at | DATETIME2 | - | Nullable |

**Indexes**:
- PK: id
- Compound: (sender_id, recipient_id, created_at DESC) - Conversation retrieval
- Compound: (recipient_id, is_read, created_at DESC) - Inbox queries
- Compound: (recipient_id, sender_id, created_at DESC) - Thread lookup

---

### Table: Reviews
**Purpose**: Apartment ratings and feedback

| Field | Type | Key | Notes |
|-------|------|-----|-------|
| id | UNIQUEIDENTIFIER | PK | UUID |
| reviewer_id | UNIQUEIDENTIFIER | FK → Users | Tenant who reviewed |
| apartment_id | UNIQUEIDENTIFIER | FK → Apartments | Reviewed property |
| rating | INT | - | 1-5 stars |
| comment | NVARCHAR(1000) | - | Written review |
| created_at | DATETIME2 | - | SYSUTCDATETIME() |

**Indexes**:
- PK: id
- Regular: apartment_id
- Regular: reviewer_id

---

### Table: Payments
**Purpose**: Payment transaction tracking

| Field | Type | Key | Notes |
|-------|------|-----|-------|
| id | UNIQUEIDENTIFIER | PK | UUID |
| user_id | UNIQUEIDENTIFIER | FK → Users | Payer |
| amount | DECIMAL(10,2) | - | Transaction amount |
| currency | NVARCHAR(3) | - | ISO code (EUR, USD) |
| status | NVARCHAR(20) | - | pending, processing, completed, failed, refunded |
| paypal_id | NVARCHAR(255) | - | PayPal transaction ID |
| transaction_type | NVARCHAR(50) | - | listing_fee, service_fee, commission |
| created_at | DATETIME2 | - | SYSUTCDATETIME() |
| updated_at | DATETIME2 | - | Nullable |

**Indexes**:
- PK: id
- Regular: user_id
- Regular: status
- Compound: (user_id, created_at DESC)

---

## How to Use This Guide

### For Frontend Developers
1. Find your HTML page in [Mapping Tables](#complete-mapping-tables)
2. Note the "Primary API Calls" column
3. Use [API Endpoint Reference](#api-endpoint-reference) to understand the contract
4. Check request/response bodies in the reference sections

### For Backend API Developers
1. Find your API endpoint in [API Endpoint Reference](#api-endpoint-reference)
2. Note the database table(s) involved
3. Use [Database Tables Reference](#database-tables-complete-reference) for field details
4. Check indexes to understand query optimization

### For Database Administrators
1. Use [Database Tables Reference](#database-tables-complete-reference)
2. Understand the index strategy for each table
3. Review foreign key relationships for CASCADE/SET NULL behavior
4. Monitor query performance against documented indexes

### For QA/Testing Teams
1. Review user flows in [Page Navigation Flow](#page-navigation-flow-diagram)
2. Extract test scenarios from [Data Flow Sequence Diagram](#data-flow-sequence-diagram)
3. Use [Complete Mapping Table](#complete-mapping-tables) for traceability
4. Validate database state changes against documented table structures

### For System Architects
1. Review overall three-layer architecture in [Overview](#overview)
2. Check [API Endpoint Organization](#api-endpoint-organization-diagram) for scalability
3. Understand role-based access patterns (Tenant, Landlord, Admin in [Page Navigation Flow](#page-navigation-flow-diagram))
4. Plan future features using existing patterns

---

## Key Architectural Patterns

### 1. **Schema-as-Contract Pattern**
Each major domain (Apartments, ViewingRequests, Favorites, Notifications, Messages) has:
- SQL schema definition in `/docs/sql/` (e.g., FAVORITES-SCHEMA.sql)
- JSDoc type definitions in backend/routes/ (e.g., FavoriteRow, FavoriteDTO)
- Transformation functions mapping SQL → JavaScript
- DB-free unit tests validating transformations

**Benefit**: Type safety without TypeScript compiler + clear data contracts between layers

### 2. **Cascading Deletes Strategy**
- **CASCADE**: User deletion cascades to all user-owned data (Favorites, Messages as sender, Viewing requests)
- **SET NULL**: Apartment deletion in Messages sets apartment_id to NULL (preserves message history)

### 3. **Index Optimization Strategy**
- Single-field indexes for exact match queries (email, role)
- Compound indexes for common query patterns:
  - (user_id, is_read, created_at DESC) for unread notifications
  - (sender_id, recipient_id, created_at DESC) for message conversation retrieval
  - (city, price) for apartment filtering

### 4. **DTO (Data Transfer Object) Pattern**
- Internal SQL rows (with user_id, sensitive flags) never exposed to clients
- Transformation functions explicitly map SQL fields → client-safe DTO fields
- Example: FavoriteRow (4 fields) → FavoriteDTO (2 fields)

### 5. **Notification Trigger Pattern**
- Domain events (viewing request created, message sent, payment completed) automatically insert notifications
- Notifications serve as an audit trail + user notification stream
- Supports type-filtering and unread count queries

---

## Development Checklist for New Features

When adding a new feature/page, follow this checklist:

- [ ] **Database**: Create SQL schema file in `docs/sql/` with indexes documented
- [ ] **Types**: Add JSDoc typedefs in backend/routes/
- [ ] **Transformation**: Create DTO transformation functions (SQL field naming → camelCase)
- [ ] **API**: Implement route handlers in backend/routes/
- [ ] **Frontend**: Create HTML page with fetch calls to API
- [ ] **Tests**: DB-free schema contract tests validating field counts and transformations
- [ ] **Documentation**: Update API endpoint reference and field mappings
- [ ] **Integration**: Add to navigation flow and page diagrams

---

## Summary Statistics

| Metric | Count |
|--------|-------|
| HTML Frontend Pages | 40+ |
| API Endpoint Groups | 11 |
| HTTP Endpoints | 50+ |
| Database Tables | 9 |
| Identified Indexes | 25+ |
| Documented SQL Fields | 150+ |
| API Methods (GET/POST/PUT/DELETE) | 70+ |

---

## Version History

| Version | Date | Changes |
|---------|------|---------|
| 1.0 | Feb 12, 2026 | Initial comprehensive documentation (Phase 5B) |

---

## Quick Reference: Common Queries

### Get a User's Favorites
```sql
SELECT a.* FROM Apartments a
JOIN Favorites f ON a.id = f.apartment_id
WHERE f.user_id = @user_id
ORDER BY f.created_at DESC
```
**API**: GET /api/favorites?limit=20&offset=0

### Get Unread Notifications for User
```sql
SELECT * FROM Notifications
WHERE user_id = @user_id AND is_read = 0
ORDER BY created_at DESC
-- Uses Index: (user_id, is_read, created_at DESC)
```
**API**: GET /api/notifications?filter=unread

### Get Message Thread Between Two Users
```sql
SELECT * FROM Messages
WHERE (sender_id = @user_id AND recipient_id = @other_user_id)
   OR (sender_id = @other_user_id AND recipient_id = @user_id)
ORDER BY created_at DESC
-- Uses Index: (recipient_id, sender_id, created_at DESC)
```
**API**: GET /api/messages/:conversationUserId?limit=20

### Get Apartments Filtered by Criteria
```sql
SELECT * FROM Apartments
WHERE city = @city AND price BETWEEN @minPrice AND @maxPrice
  AND rooms >= @minRooms AND furnished = @furnished
ORDER BY price ASC
-- Uses Indexes: (city), (price), (rooms), (furnished)
```
**API**: GET /api/apartments?city=Berlin&minPrice=800&maxPrice=1500&minRooms=2&furnished=true

### Get Viewing Requests for Landlord
```sql
SELECT vr.*, a.title, u.firstName, u.lastName FROM ViewingRequests vr
JOIN Apartments a ON vr.apartment_id = a.id
JOIN Users u ON vr.applicant_id = u.id
WHERE vr.landlord_id = @user_id
ORDER BY vr.viewing_date DESC
```
**API**: GET /api/viewing-requests (when user is landlord)

---

## Related Documentation

- [FRONTEND-API-SQL-MAPPING.md](./FRONTEND-API-SQL-MAPPING.md) - Detailed field-by-field mapping tables
- [SCHEMA-CONTRACT.md](./SCHEMA-CONTRACT.md) - Domain schema definitions and contracts
- [PHASE-5B-COMPLETION-SUMMARY.md](./PHASE-5B-COMPLETION-SUMMARY.md) - Domains: Favorites, Notifications, Messages

---

**End of Document**

For questions or updates, refer to the documentation files or review the Mermaid diagrams included in this guide.
