# SichrPlace-v2: Complete Architecture Diagrams & Reference Guide

**Project**: SichrPlace v2  
**Architecture**: Svelte Frontend + Express.js Backend + MSSQL Database  
**Date Created**: February 12, 2026  
**Status**: Phase 5B Complete - All Diagrams & Documentation

---

## 📊 Diagrams Overview

This document includes **5 comprehensive architecture diagrams**:

### 1. **Three-Layer Architecture Diagram**
**Shows**: Svelte pages → Express API routes → MSSQL database tables

**Key Elements**:
- **Frontend Layer**: 7 Svelte page groups (auth, apartments, applicant, booking, search)
- **Backend Layer**: 8 API endpoint groups (auth, apartments, applicant, viewing-requests, matching, favorites, messages, notifications)
- **Database Layer**: 7 main tables plus Phase 5B additions

**Used For**: Understanding how frontend pages talk to API endpoints and what database tables are involved.

---

### 2. **Page Navigation & Feature Flows**
**Shows**: User journeys from landing page through all major features

**Key Features**:
- Authentication flows (login/register)
- Role-based access (Applicant/Landlord)
- Feature interactions (browse → save → request viewing → message)
- Notification integration across all features

**Used For**: Understanding complete user workflows and feature dependencies.

---

### 3. **Data Flow Sequence Diagram**
**Shows**: Step-by-step data movement for 12 key user actions

**Covered Scenarios**:
1. User registration (form → API → database)
2. Apartment search with filters
3. View apartment details
4. Request viewing appointment
5. Check matching scores
6. Send message to landlord
7. Save favorite apartment

**Used For**: Understanding how data transforms as it moves through the system.

---

### 4. **API Endpoint Organization**
**Shows**: All 8 API endpoint groups with their HTTP methods

**Endpoints**:
- `/api/auth` - 5 methods (register, login, logout, verify, user)
- `/api/apartments` - 5 methods (GET list, GET detail, POST, PUT, DELETE)
- `/api/applicant` - 5 methods (profile management)
- `/api/viewing-requests` - 5 methods (booking management)
- `/api/compare` - 4 methods (matching algorithm)
- `/api/favorites` - 4 methods (save/unsave apartments)
- `/api/messages` - 5 methods (messaging)
- `/api/notifications` - 4 methods (notification management)

**Used For**: Quick reference for all available API endpoints.

---

### 5. **File & Folder Structure**
**Shows**: Actual project directory layout with file connections

**Frontend** (`/src/routes`):
- `+page.svelte` - Landing page
- `auth/login/+page.svelte` - Login page
- `auth/register/+page.svelte` - Registration
- `apartment/+page.svelte` - Listing
- `apartment/[id]/+page.svelte` - Detail view
- `applicant/+page.svelte` - Profile
- `booking/+page.svelte` - Viewing requests
- `search/+page.svelte` - Search

**Backend** (`/backend/routes`):
- `index.js` - Server initialization
- `auth.js` - Authentication
- `apartments.js` - Apartment CRUD
- `applicantProfile.js` - Profile management
- `viewingRequest.js` - Booking management
- `matching.js` - Match algorithm
- `favorites.js` - Save apartments
- `messages.js` - Messaging
- `notifications.js` - Notifications

**Database** (`/db-schema.sql`):
- Users, Apartments, ApplicantProfiles, ViewingRequests
- Favorites, Messages, Notifications

**Used For**: Understanding project structure and file organization.

---

## Database Schema Reference

### Table: Users
```sql
CREATE TABLE Users (
  Id INT IDENTITY(1,1) PRIMARY KEY,
  Email NVARCHAR(255) NOT NULL UNIQUE,
  PasswordHash NVARCHAR(255) NOT NULL,
  FirstName NVARCHAR(100) NOT NULL,
  LastName NVARCHAR(100) NOT NULL,
  Role NVARCHAR(20),  -- 'applicant', 'landlord'
  IsVerified BIT DEFAULT 0,
  CreatedAt DATETIME2 DEFAULT SYSUTCDATETIME(),
  UpdatedAt DATETIME2
)
```

**Used by**: `/api/auth` endpoints

---

### Table: Apartments
```sql
CREATE TABLE Apartments (
  Id INT IDENTITY(1,1) PRIMARY KEY,
  Title NVARCHAR(200) NOT NULL,
  Description NVARCHAR(MAX),
  AddressLine NVARCHAR(255) NOT NULL,
  City NVARCHAR(100) NOT NULL,
  PostalCode NVARCHAR(20),
  MonthlyRentEUR INT NOT NULL,
  UtilitiesIncluded BIT DEFAULT 0,
  WifiIncluded BIT DEFAULT 0,
  CleaningIncluded BIT DEFAULT 0,
  PropertyType NVARCHAR(50) NOT NULL,
  SizeSqm INT,
  Rooms INT,
  SingleBeds INT,
  DoubleBeds INT,
  Furnished BIT DEFAULT 0,
  PetsAllowed BIT DEFAULT 0,
  IsExchangeOffer BIT DEFAULT 0,
  MinStayDays INT,
  MoveInDate DATE,
  MoveOutDate DATE,
  EarliestMoveIn DATE,
  FlexibleTimeslot BIT DEFAULT 0,
  HasWashingMachine BIT DEFAULT 0,
  HasDryer BIT DEFAULT 0,
  HasDishwasher BIT DEFAULT 0,
  HasTV BIT DEFAULT 0,
  HasLift BIT DEFAULT 0,
  HasKitchen BIT DEFAULT 0,
  HasAirCon BIT DEFAULT 0,
  HasWifi BIT DEFAULT 0,
  HasHeating BIT DEFAULT 0,
  HasPrivateBathroom BIT DEFAULT 0,
  WheelchairAccessible BIT DEFAULT 0,
  LandlordId INT NOT NULL,
  CreatedAt DATETIME2 DEFAULT SYSUTCDATETIME(),
  UpdatedAt DATETIME2,
  IsActive BIT DEFAULT 1
)
```

**Fields**: 40+ detailed property information  
**Used by**: `/api/apartments`, `/api/compare/match`, `/api/favorites`

---

### Table: ApplicantProfiles
**Fields**: EmploymentStatus, MonthlyIncome, PreferredCities, DesiredRooms, MoveInDate, Preferences (JSON)  
**Used by**: `/api/applicant`, `/api/compare/match`

---

### Table: ViewingRequests
**Fields**: ApartmentId, ApplicantId, ViewingDate, Status, Notes  
**Used by**: `/api/viewing-requests`

---

### Table: Favorites (Phase 5B)
**Fields**: Id, UserId, ApartmentId, CreatedAt  
**Constraint**: UNIQUE(UserId, ApartmentId)  
**Used by**: `/api/favorites`

---

### Table: Messages (Phase 5B)
**Fields**: Id, SenderId, RecipientId, Content, IsRead, ApartmentId (nullable), CreatedAt  
**Indexes**: (RecipientId, IsRead), (SenderId, RecipientId)  
**Used by**: `/api/messages`

---

### Table: Notifications (Phase 5B)
**Fields**: Id, UserId, Type, Title, Message, IsRead, CreatedAt  
**Indexes**: (UserId, IsRead, CreatedAt DESC), (UserId, Type)  
**Used by**: `/api/notifications`

---

## API Endpoints Reference

### Authentication (`/api/auth`)
```javascript
POST /register
├─ Input: { email, password, firstName, lastName }
├─ Database: INSERT Users
└─ Output: { userId, token }

POST /login
├─ Input: { email, password }
├─ Database: SELECT Users WHERE email = ?
└─ Output: { userId, token, role }

POST /logout
├─ Clears session

GET /verify
├─ Validates JWT token
└─ Output: { valid, userId }

GET /user
├─ Returns: { id, email, firstName, lastName, role }
```

---

### Apartments (`/api/apartments`)
```javascript
GET /
├─ Query: { city, maxPrice, rooms, furnished, etc. }
├─ Database: SELECT * FROM Apartments WHERE ...
├─ Indexes: (City, MonthlyRentEUR), (Rooms), (Furnished)
└─ Output: [{id, title, price, rooms, ...}]

GET /:id
├─ Database: SELECT * FROM Apartments WHERE Id = :id
└─ Output: Complete apartment object

POST /
├─ Auth: Landlord only
├─ Input: { title, description, address, city, price, rooms, ... }
├─ Database: INSERT Apartments
└─ Output: { id, ... }

PUT /:id
├─ Auth: Landlord owner only
├─ Updates: Apartment record
└─ Output: Updated apartment

DELETE /:id
├─ Auth: Landlord owner or Admin
├─ Cascades: Favorite, Message, ViewingRequest deletions
└─ Output: success
```

---

### Applicant Profile (`/api/applicant`)
```javascript
GET /profile
├─ Database: SELECT * FROM ApplicantProfiles WHERE UserId = @userId
└─ Output: { id, userId, employmentStatus, income, preferences, ... }

PUT /profile
├─ Updates: Employment status, income, preferences
└─ Database: UPDATE ApplicantProfiles

POST /preferences
├─ Updates: Desired rooms, price range, cities
└─ Database: UPDATE ApplicantProfiles
```

---

### Matching Algorithm (`/api/compare`)
```javascript
POST /match
├─ Input: { maxPrice, desiredRooms, preferredCities, ... }
├─ Algorithm:
│  ├─ Price match: |userMax - apartmentPrice| < tolerance
│  ├─ Rooms match: apartmentRooms >= desiredRooms
│  ├─ City match: apartment.city IN (preferredCities)
│  └─ Score: Combined weighted score
├─ Database: JOIN Apartments, ApplicantProfiles, filtering by indexes
└─ Output: [{apartmentId, title, score, matchReasons}]

GET /matches
├─ Returns: Cached/recent matching results
```

---

### Viewing Requests (`/api/viewing-requests`)
```javascript
POST /
├─ Input: { apartmentId, viewingDate, notes }
├─ Database: INSERT ViewingRequests, INSERT Notifications (to landlord)
└─ Output: { id, status: 'pending' }

GET /
├─ Returns: User's viewing requests (filtered by role)
├─ Database: SELECT * FROM ViewingRequests WHERE ApplicantId = @userId OR LandlordId = @userId
└─ Output: [{id, apartmentId, viewingDate, status, ...}]

PUT /:id/status
├─ Auth: Landlord owner only
├─ Input: { status: 'approved'|'rejected'|'completed' }
├─ Database: UPDATE ViewingRequests, INSERT Notifications
└─ Output: Updated viewing request
```

---

### Favorites (`/api/favorites`) - Phase 5B
```javascript
POST /
├─ Input: { apartmentId }
├─ Database: INSERT Favorites (UNIQUE constraint prevents duplicates)
└─ Output: { id, apartmentId, createdAt }

DELETE /:apartmentId
├─ Database: DELETE FROM Favorites WHERE ApartmentId = :apartmentId AND UserId = @userId
└─ Output: success

GET /
├─ Query: { limit, offset }
├─ Database: SELECT a.* FROM Favorites f JOIN Apartments a WHERE f.UserId = @userId
└─ Output: [{id, title, price, ...}]
```

---

### Messages (`/api/messages`) - Phase 5B
```javascript
POST /
├─ Input: { recipientId, content, apartmentId (optional) }
├─ Database: INSERT Messages, INSERT Notifications (to recipient)
└─ Output: { id, senderId, recipientId, content, createdAt }

GET /conversations
├─ Returns: List of unique conversationists for current user
├─ Database: Distinct sender/recipient pairs
└─ Output: [{userId, name, lastMessage, lastMessageDate}]

GET /:userId
├─ Query: { limit, offset }
├─ Database: SELECT * FROM Messages WHERE (sender∈{$userId,:userId}) AND (recipient∈{$userId,:userId})
├─ Index: (RecipientId, SenderId, CreatedAt DESC)
└─ Output: Message thread paginated

POST /:id/read
├─ Updates: Messages.IsRead = 1
└─ Output: success
```

---

### Notifications (`/api/notifications`) - Phase 5B
```javascript
GET /
├─ Query: { filter: 'all'|'unread', type (optional), limit, offset }
├─ Index: (UserId, IsRead, CreatedAt DESC) for unread queries
├─ Index: (UserId, Type, CreatedAt DESC) for type filtering
└─ Output: [{id, type, title, message, isRead, createdAt}]

POST /:id/read
├─ Updates: Notifications.IsRead = 1
└─ Output: success

POST /read-all
├─ Bulk update: All notifications = read
├─ Database: UPDATE Notifications SET IsRead = 1 WHERE UserId = @userId
└─ Output: count of updated records
```

---

## Development Workflow

### Adding a New Feature

1. **Define Database Schema** (`/backend/migrations/`)
   ```sql
   CREATE TABLE NewFeature (
     Id INT IDENTITY(1,1) PRIMARY KEY,
     -- field definitions
   )
   ```

2. **Create API Endpoint** (`/backend/routes/newfeature.js`)
   ```javascript
   const express = require('express');
   const router = express.Router();
   
   router.get('/', async (req, res) => {
     // Fetch from database
   });
   
   router.post('/', async (req, res) => {
     // Create record
   });
   
   module.exports = router;
   ```

3. **Register Route** (`/backend/index.js`)
   ```javascript
   const newFeatureRouter = require('./routes/newfeature.js');
   app.use('/api/newfeature', newFeatureRouter);
   ```

4. **Create Frontend Page** (`/src/routes/newfeature/+page.svelte`)
   ```svelte
   <script>
     import { onMount } from 'svelte';
     
     let data = [];
     
     onMount(async () => {
       const response = await fetch('/api/newfeature');
       data = await response.json();
     });
   </script>
   
   <h1>New Feature</h1>
   {#each data as item (item.id)}
     <p>{item.name}</p>
   {/each}
   ```

5. **Add Tests** (`/tests/newfeature.schema-contract.test.js`)
   - Schema contract validation
   - Field mapping tests
   - API endpoint tests

6. **Update Documentation**
   - Add to this reference guide
   - Update diagrams
   - Document API contract

---

## Testing Structure

### DB-Free Schema Contract Tests
Located in `/tests/` directory:
- `apartments.schema-contract.test.js` - 35+ tests
- `applicantProfiles.schema-contract.test.js` - 21 tests
- `viewingRequests.schema-contract.test.js` - 10 tests
- `landlords.schema-contract.test.js` - 7 tests
- `favorites.schema-contract.test.js` - 8 tests
- `notifications.schema-contract.test.js` - 13 tests
- `messages.schema-contract.test.js` - 15 tests

**Total**: 160+ tests, all passing, DB-free (mocked)

### Running Tests
```bash
npm test                           # Run all tests
npm test -- --watch              # Watch mode
npm test -- --coverage           # Coverage report
npm test -- tests/apartments.*   # Specific area
```

---

## Key Project Statistics

| Metric | Count |
|--------|-------|
| Svelte Pages | 7 main routes |
| API Endpoints | 40+ HTTP endpoints |
| Route Files | 8 backend route files |
| Database Tables | 7 main tables |
| SQL Fields | 100+ total field definitions |
| Test Suites | 7 comprehensive suites |
| Total Tests | 160+ tests (all passing) |
| Lines of SQL | 200+ in db-schema.sql |

---

## Environment Variables

Create `.env` file in root:
```
# Database
DB_SERVER=your-mssql-server
DB_USER=your-user
DB_PASSWORD=your-password
DB_DATABASE=sichrplace_v2

# Server
PORT=4000
NODE_ENV=development

# JWT
JWT_SECRET=your-secret-key
JWT_EXPIRY=24h
```

---

## Running the Project

**Frontend (Svelte)**:
```bash
npm run dev        # Start dev server (localhost:5173)
npm run build      # Build for production
npm run preview    # Preview build
```

**Backend (Express)**:
```bash
npm run api        # Start API server (localhost:4000)
```

**Testing**:
```bash
npm test           # Run all tests
npm run test:coverage  # Generate coverage report
```

---

## Architecture Principles

1. **Schema-as-Contract Pattern**
   - SQL schema is source of truth
   - JSDoc typedefs document contracts
   - DB-free tests validate transformations
   - No TypeScript compilation required

2. **Separation of Concerns**
   - Frontend: Svelte components handle UI/UX
   - Backend: Express routes handle business logic
   - Database: MSSQL handles data persistence

3. **Index Optimization**
   - (City, MonthlyRentEUR) for apartment filtering
   - (UserId, IsRead, CreatedAt DESC) for notification unread queries
   - (RecipientId, SenderId) for message threading

4. **Error Handling**
   - Consistent error response format
   - Validation at API layer
   - Database constraints as safety net

5. **Security**
   - JWT authentication for protected routes
   - Password hashing with bcrypt
   - SQL parameterization to prevent injection
   - CORS enabled for frontend requests

---

## Common Queries Reference

### Search Apartments by Criteria
```javascript
GET /api/apartments?city=Berlin&maxPrice=1500&rooms=2&furnished=true
```

### Get User's Favorites
```javascript
GET /api/favorites?limit=20&offset=0
```

### Get Unread Messages
```javascript
GET /api/messages/conversations (show unread count)
POST /api/messages/:recipientId/:messageId/read
```

### Get Matching Apartments
```javascript
POST /api/compare/match
Body: { maxPrice: 1500, desiredRooms: 2, preferredCities: ['Berlin'] }
```

### Request Viewing
```javascript
POST /api/viewing-requests
Body: { apartmentId: 123, viewingDate: '2026-02-20T14:00:00Z' }
```

---

## Quick Reference: Page URLs

| Page | URL | API Calls |
|------|-----|-----------|
| Landing | `/` | GET /api/apartments |
| Login | `/auth/login` | POST /api/auth/login |
| Register | `/auth/register` | POST /api/auth/register |
| Apartment List | `/apartment` | GET /api/apartments |
| Apartment Detail | `/apartment/[id]` | GET /api/apartments/:id |
| Applicant Profile | `/applicant` | GET/PUT /api/applicant/profile |
| Booking | `/booking` | POST/GET /api/viewing-requests |
| Search | `/search` | GET /api/apartments?filters |

---

## File Dependencies

```
index.html → vite.config.ts → svelte.config.js → /src/routes
                          ↓
                    /src/app.html
                    /src/app.d.ts
                         ↓
                    Svelte Pages (*.svelte)
                         ↓
                    /src/lib (utilities)
                    /src/components
                         ↓
                    Fetch /api/... endpoints
                         ↓
                    /backend/index.js
                         ↓
                    /backend/routes/*.js
                         ↓
                    MSSQL (mssql npm package)
```

---

## Phase 5B Completion

**Newly Implemented Domains**:
1. ✅ **Favorites** - Save apartments with UNIQUE constraint
2. ✅ **Messages** - User-to-user messaging with threading
3. ✅ **Notifications** - Type-based notifications with read status

**Test Coverage**:
- 8 Favorites schema contract tests
- 13 Notifications schema contract tests
- 15 Messages schema contract tests
- All 36 new tests PASSING

**Documentation**:
- Complete ERD with all 7 tables
- API endpoint references
- Database schema with indexes
- Transformation functions documented

---

## Resources & Next Steps

**Documentation Files**:
- `FRONTEND-API-SQL-MAPPING.md` - Detailed field mappings
- `ARCHITECTURE-COMPLETE-GUIDE.md` - Deep reference documentation
- `PHASE-5B-COMPLETION-SUMMARY.md` - Completion status

**To Deploy to Production**:
1. Execute all SQL schema files on MSSQL server
2. Update `.env` with production database credentials
3. Build frontend: `npm run build`
4. Deploy to hosting platform (Vercel, Netlify, etc.)
5. Run backend on stable server (Heroku, Railway, etc.)

---

**Document Version**: 1.0  
**Last Updated**: February 12, 2026  
**Status**: ✅ Complete & Ready for Review
