# SichrPlace: Frontend Pages → API Endpoints → SQL Fields Mapping

**Reference Document for Full-Stack Integration**

---

## Table of Contents

1. [Authentication Flow](#authentication-flow)
2. [Apartment Management](#apartment-management)
3. [Viewing Requests](#viewing-requests)
4. [Messaging & Communication](#messaging--communication)
5. [User Dashboards](#user-dashboards)
6. [Favorites & Notifications](#favorites--notifications)
7. [Payments & Reviews](#payments--reviews)
8. [Database Tables Reference](#database-tables-reference)

---

## Authentication Flow

### Login Page
**Frontend**: `login.html`, `login-new.html`

| Layer | Endpoint | Method | Key Parameters | SQL Tables | SQL Fields |
|-------|----------|--------|-----------------|------------|------------|
| **API** | `/api/auth/login` | POST | email, password | `Users` | id, email, password_hash, role, isVerified |
| **Database** | - | - | - | `Users` | Credential validation, session token generation |

**Request Body**:
```json
{
  "email": "user@example.com",
  "password": "securePassword123"
}
```

**Response**:
```json
{
  "success": true,
  "token": "jwt_token",
  "user": {
    "id": "uuid",
    "email": "user@example.com",
    "role": "tenant|landlord",
    "firstName": "John",
    "lastName": "Doe"
  }
}
```

---

### Registration Page
**Frontend**: `register.html`, `create-account.html`

| Layer | Endpoint | Method | Key Parameters | SQL Tables | SQL Fields |
|-------|----------|--------|-----------------|------------|------------|
| **API** | `/api/auth/register` | POST | firstName, lastName, email, password, phone, role, terms | `Users` | All user fields |
| **Database** | - | - | - | `Users` | Unique email constraint, password hashing |

**Request Body**:
```json
{
  "firstName": "John",
  "lastName": "Doe",
  "email": "john@example.com",
  "phone": "+1234567890",
  "username": "johndoe",
  "password": "SecurePass123!",
  "role": "tenant",
  "terms": true
}
```

**SQL Insert**:
```sql
INSERT INTO Users (id, email, firstName, lastName, phone, role, password_hash, isVerified, created_at)
VALUES (NEWID(), 'john@example.com', 'John', 'Doe', '+1234567890', 'tenant', hash(...), 0, SYSUTCDATETIME())
```

---

### Email Verification Page
**Frontend**: `verify-email.html`

| Layer | Endpoint | Method | Key Parameters | SQL Tables | SQL Fields |
|-------|----------|--------|-----------------|------------|------------|
| **API** | `/api/auth/verify-email` | POST | email, verificationCode | `Users` | email, isVerified |
| **API** | `/api/auth/resend-verification` | POST | email | `Users` | email |
| **Database** | - | - | - | `Users` | isVerified boolean flag |

**Update Query**:
```sql
UPDATE Users SET isVerified = 1, updated_at = SYSUTCDATETIME()
WHERE email = 'john@example.com' AND verificationCode = 'code123'
```

---

### Password Reset Flow
**Frontend**: `forgot-password.html`, `reset-password.html`

| Layer | Endpoint | Method | Key Parameters | SQL Tables | SQL Fields |
|-------|----------|--------|-----------------|------------|------------|
| **API** | `/api/auth/forgot-password` | POST | email | `Users` | email |
| **API** | `/api/auth/reset-password` | POST | resetToken, newPassword | `Users` | password_hash |
| **Database** | - | - | - | `Users` | password_hash update, reset token tracking |

**Password Reset Update**:
```sql
UPDATE Users SET password_hash = hash('newPassword123'), updated_at = SYSUTCDATETIME()
WHERE id = 'user_uuid' AND resetToken = 'token123' AND resetTokenExpires > SYSUTCDATETIME()
```

---

## Apartment Management

### Apartment Listing Page
**Frontend**: `apartments-listing.html`, `marketplace.html`

| Layer | Endpoint | Method | Key Parameters | SQL Tables | SQL Fields |
|-------|----------|--------|-----------------|------------|------------|
| **API** | `/api/apartments` | GET | limit, offset, city, minPrice, maxPrice, minRooms, maxRooms, furnished, petFriendly | `Apartments` | All columns |
| **Database** | - | - | - | `Apartments` | Query with indexes on (city, price), (rooms), (furnished), (pet_friendly) |

**Query Example**:
```sql
SELECT * FROM Apartments 
WHERE city = 'Berlin' 
  AND price BETWEEN 500 AND 2000 
  AND rooms >= 2 
  AND furnished = 1 
  AND pet_friendly = 1
ORDER BY created_at DESC
OFFSET 0 ROWS FETCH NEXT 20 ROWS ONLY
```

**API Response**:
```json
{
  "success": true,
  "data": [
    {
      "id": "apt_uuid",
      "landlord_id": "landlord_uuid",
      "title": "Beautiful 2-room apartment",
      "description": "Cozy apartment in the city center",
      "address": "123 Main St",
      "city": "Berlin",
      "price": 1200,
      "rooms": 2,
      "furnished": true,
      "pet_friendly": true,
      "images": ["url1", "url2"],
      "created_at": "2026-02-12T10:00:00Z"
    }
  ],
  "count": 42
}
```

---

### Advanced Search Page
**Frontend**: `advanced-search.html`, `property-map.html`

| Layer | Endpoint | Method | Key Parameters | SQL Tables | SQL Fields |
|-------|----------|--------|-----------------|------------|------------|
| **API** | `/api/advanced-search` | GET | All apartment filters + proximity, amenities | `Apartments` | All columns plus calculated fields |
| **Database** | - | - | - | `Apartments` | Geospatial indexes, full-text search indexes |

**Advanced Filter Query**:
```sql
SELECT * FROM Apartments 
WHERE city IN ('Berlin', 'Munich', 'Hamburg')
  AND price BETWEEN @minPrice AND @maxPrice
  AND rooms IN (1, 2, 3)
  AND furnished = 1
  AND EXISTS (SELECT 1 FROM AmenityJoin WHERE apartment_id = Apartments.id AND amenity = 'gym')
ORDER BY price ASC
```

---

### Add Property Page (Landlord)
**Frontend**: `add-property.html`

| Layer | Endpoint | Method | Key Parameters | SQL Tables | SQL Fields |
|-------|----------|--------|-----------------|------------|------------|
| **API** | `/api/apartments` | POST | title, description, address, city, price, rooms, furnished, petFriendly, amenities, images | `Apartments` | All columns |
| **Database** | - | - | - | `Apartments` | Insert new apartment record |

**Request Body**:
```json
{
  "title": "Beautiful 2-room apartment",
  "description": "Modern apartment in city center",
  "address": "123 Main St, Berlin",
  "city": "Berlin",
  "price": 1200,
  "rooms": 2,
  "furnished": true,
  "petFriendly": true,
  "amenities": ["gym", "parking", "elevator"],
  "images": ["image_url_1", "image_url_2"]
}
```

**SQL Insert**:
```sql
INSERT INTO Apartments (id, landlord_id, title, description, address, city, price, rooms, furnished, pet_friendly, images, created_at)
VALUES (NEWID(), 'landlord_uuid', 'Beautiful 2-room apartment', ..., 'Berlin', 1200, 2, 1, 1, '["url1","url2"]', SYSUTCDATETIME())
```

---

### Apartment Detail/Offer Page
**Frontend**: `offer.html`

| Layer | Endpoint | Method | Key Parameters | SQL Tables | SQL Fields |
|-------|----------|--------|-----------------|------------|------------|
| **API** | `/api/apartments/:id` | GET | apartment_id | `Apartments`, `Landlords`, `Reviews` | All apartment fields + landlord info |
| **Database** | - | - | - | `Apartments` | Single record fetch with joins |

**Join Query**:
```sql
SELECT 
  a.*, 
  l.id AS landlord_id,
  l.company_name,
  u.firstName,
  u.lastName,
  (SELECT AVG(rating) FROM Reviews WHERE apartment_id = a.id) AS avg_rating,
  (SELECT COUNT(*) FROM Reviews WHERE apartment_id = a.id) AS review_count
FROM Apartments a
LEFT JOIN Landlords l ON a.landlord_id = l.id
LEFT JOIN Users u ON l.user_id = u.id
WHERE a.id = 'apt_uuid'
```

---

## Viewing Requests

### Viewing Request Creation
**Frontend**: `viewing-request.html`

| Layer | Endpoint | Method | Key Parameters | SQL Tables | SQL Fields |
|-------|----------|--------|-----------------|------------|------------|
| **API** | `/api/viewing-requests` | POST | apartment_id, viewing_date, notes | `ViewingRequests` | All columns |
| **Database** | - | - | - | `ViewingRequests` | Insert with FK constraints |

**Request Body**:
```json
{
  "apartment_id": "apt_uuid",
  "viewing_date": "2026-02-20T14:00:00Z",
  "notes": "Interested in this apartment"
}
```

**SQL Insert**:
```sql
INSERT INTO ViewingRequests (id, applicant_id, apartment_id, landlord_id, viewing_date, status, notes, created_at)
SELECT NEWID(), @user_id, 'apt_uuid', landlord_id, '2026-02-20T14:00:00Z', 'pending', 'Interested...', SYSUTCDATETIME()
FROM Apartments WHERE id = 'apt_uuid'
```

---

### Viewing Requests Dashboard
**Frontend**: `viewing-requests-dashboard.html`

| Layer | Endpoint | Method | Key Parameters | SQL Tables | SQL Fields |
|-------|----------|--------|-----------------|------------|------------|
| **API** | `/api/viewing-requests` | GET | user_id, role, status, limit, offset | `ViewingRequests`, `Apartments`, `Users` | All viewing request fields |
| **Database** | - | - | - | `ViewingRequests` | Filtered query by applicant_id or landlord_id |

**Query for Applicants**:
```sql
SELECT 
  vr.*,
  a.title,
  a.address,
  a.city,
  a.price,
  u.firstName,
  u.lastName
FROM ViewingRequests vr
JOIN Apartments a ON vr.apartment_id = a.id
JOIN Users u ON vr.landlord_id = u.id
WHERE vr.applicant_id = @user_id
ORDER BY vr.viewing_date DESC
```

---

### Viewing Request Status Update
**Frontend**: `viewing-requests-dashboard.html` (Landlord)

| Layer | Endpoint | Method | Key Parameters | SQL Tables | SQL Fields |
|-------|----------|--------|-----------------|------------|------------|
| **API** | `/api/viewing-requests/:id/status` | PUT | status (approved, rejected, completed) | `ViewingRequests` | status field |
| **Database** | - | - | - | `ViewingRequests` | Update status field |

**Status Update Query**:
```sql
UPDATE ViewingRequests 
SET status = 'approved', updated_at = SYSUTCDATETIME()
WHERE id = 'viewing_req_uuid' AND landlord_id = @user_id

-- Also triggers notification creation
INSERT INTO Notifications (id, user_id, type, title, message, created_at)
VALUES (NEWID(), @applicant_id, 'viewing_approved', 'Viewing Request Approved', '...', SYSUTCDATETIME())
```

---

## Messaging & Communication

### Chat/Messages Page
**Frontend**: `chat.html`, `chat-new.html`

| Layer | Endpoint | Method | Key Parameters | SQL Tables | SQL Fields |
|-------|----------|--------|-----------------|------------|------------|
| **API** | `/api/messages/conversations` | GET | user_id, limit, offset | `Messages`, `Users` | Distinct conversations |
| **API** | `/api/messages/:userId` | GET | sender_id, recipient_id, limit, offset | `Messages`, `Apartments` | Message thread |
| **API** | `/api/messages` | POST | recipient_id, content, apartment_id (optional) | `Messages` | All message fields |
| **API** | `/api/messages/:id/read` | POST | message_id | `Messages` | is_read field |
| **Database** | - | - | - | `Messages` | Insert/update with FK constraints |

**Get Conversations Query**:
```sql
SELECT DISTINCT
  CASE 
    WHEN sender_id = @user_id THEN recipient_id 
    ELSE sender_id 
  END AS conversation_user_id,
  (SELECT u.firstName + ' ' + u.lastName FROM Users u 
   WHERE u.id = CASE WHEN sender_id = @user_id THEN recipient_id ELSE sender_id END) AS user_name,
  (SELECT TOP 1 content FROM Messages m2 
   WHERE (m2.sender_id = @user_id AND m2.recipient_id = CASE WHEN sender_id = @user_id THEN recipient_id ELSE sender_id END)
      OR (m2.sender_id = CASE WHEN sender_id = @user_id THEN recipient_id ELSE sender_id END AND m2.recipient_id = @user_id)
   ORDER BY m2.created_at DESC) AS last_message,
  (SELECT TOP 1 created_at FROM Messages m2 
   WHERE (m2.sender_id = @user_id AND m2.recipient_id = CASE WHEN sender_id = @user_id THEN recipient_id ELSE sender_id END)
      OR (m2.sender_id = CASE WHEN sender_id = @user_id THEN recipient_id ELSE sender_id END AND m2.recipient_id = @user_id)
   ORDER BY m2.created_at DESC) AS last_message_date
FROM Messages
WHERE sender_id = @user_id OR recipient_id = @user_id
ORDER BY last_message_date DESC
OFFSET 0 ROWS FETCH NEXT 20 ROWS ONLY
```

**Send Message Request**:
```json
{
  "recipient_id": "user_uuid",
  "content": "Hi, I'm interested in viewing the apartment",
  "apartment_id": "apt_uuid"  // optional
}
```

**Message Insert**:
```sql
INSERT INTO Messages (id, sender_id, recipient_id, apartment_id, content, is_read, created_at)
VALUES (NEWID(), @sender_id, 'recipient_uuid', 'apt_uuid', 'Hi, interested...', 0, SYSUTCDATETIME())

-- Trigger notification for recipient
INSERT INTO Notifications (id, user_id, type, title, message, link_url, created_at)
VALUES (NEWID(), 'recipient_uuid', 'message', 'New Message', 'From ' + @sender_name, '/chat/' + @sender_id, SYSUTCDATETIME())
```

**Mark Message Read**:
```sql
UPDATE Messages SET is_read = 1, updated_at = SYSUTCDATETIME()
WHERE id = 'msg_uuid' AND recipient_id = @user_id
```

**Message Fields Index Strategy**:
```sql
-- Index for conversation retrieval
CREATE INDEX IX_Messages_Conversation ON Messages(sender_id, recipient_id, created_at DESC)

-- Index for inbox queries
CREATE INDEX IX_Messages_Inbox ON Messages(recipient_id, is_read, created_at DESC)

-- Index for thread lookup
CREATE INDEX IX_Messages_Thread ON Messages(recipient_id, sender_id, created_at DESC)
```

---

## User Dashboards

### Applicant Dashboard
**Frontend**: `applicant-dashboard.html`

| Layer | Endpoint | Method | Key Parameters | SQL Tables | SQL Fields |
|-------|----------|--------|-----------------|------------|------------|
| **API** | `/api/user/profile` | GET | user_id | `Users`, `ApplicantProfiles`, `Favorites`, `ViewingRequests` | User and profile data |
| **API** | `/api/favorites` | GET | user_id, limit, offset | `Favorites`, `Apartments` | Saved apartments |
| **API** | `/api/viewing-requests` | GET | applicant_id | `ViewingRequests` | Viewing history |
| **API** | `/api/notifications` | GET | user_id, filter, limit, offset | `Notifications` | User notifications |
| **Database** | - | - | - | Multiple tables | Join queries across entities |

**Profile Data Query**:
```sql
SELECT 
  u.id,
  u.email,
  u.firstName,
  u.lastName,
  u.phone,
  u.role,
  u.created_at,
  ap.employment_status,
  ap.monthly_income,
  ap.desired_price_range,
  ap.desired_rooms,
  ap.move_in_date,
  ap.occupation,
  (SELECT COUNT(*) FROM Favorites WHERE user_id = u.id) AS favorites_count,
  (SELECT COUNT(*) FROM ViewingRequests WHERE applicant_id = u.id) AS viewing_count,
  (SELECT COUNT(*) FROM Notifications WHERE user_id = u.id AND is_read = 0) AS unread_notifications
FROM Users u
LEFT JOIN ApplicantProfiles ap ON u.id = ap.user_id
WHERE u.id = @user_id
```

---

### Landlord Dashboard
**Frontend**: `landlord-dashboard.html`, `landlord-extended.html`

| Layer | Endpoint | Method | Key Parameters | SQL Tables | SQL Fields |
|-------|----------|--------|-----------------|------------|------------|
| **API** | `/api/user/profile` | GET | user_id | `Users`, `Landlords` | Landlord profile |
| **API** | `/api/apartments` | GET | landlord_id | `Apartments` | Landlord's apartments |
| **API** | `/api/viewing-requests` | GET | landlord_id | `ViewingRequests` | Incoming viewing requests |
| **API** | `/api/admin/analytics` | GET | landlord_id | `Apartments`, `ViewingRequests`, `Reviews` | Property analytics |
| **Database** | - | - | - | Multiple tables | Landlord-specific data |

**Landlord Profile Query**:
```sql
SELECT 
  u.id,
  u.email,
  u.firstName,
  u.lastName,
  l.company_name,
  l.tax_id,
  l.verified,
  (SELECT COUNT(*) FROM Apartments WHERE landlord_id = l.id) AS apartment_count,
  (SELECT COUNT(*) FROM ViewingRequests WHERE landlord_id = l.id AND status = 'pending') AS pending_viewings
FROM Users u
JOIN Landlords l ON u.id = l.user_id
WHERE u.id = @user_id
```

**Landlord Analytics Query**:
```sql
SELECT 
  a.id,
  a.title,
  a.price,
  (SELECT COUNT(*) FROM ViewingRequests WHERE apartment_id = a.id) AS total_viewing_requests,
  (SELECT COUNT(*) FROM ViewingRequests WHERE apartment_id = a.id AND status = 'pending') AS pending_viewings,
  (SELECT COUNT(*) FROM Reviews WHERE apartment_id = a.id) AS review_count,
  (SELECT AVG(rating) FROM Reviews WHERE apartment_id = a.id) AS avg_rating
FROM Apartments a
WHERE a.landlord_id = @landlord_id
ORDER BY a.created_at DESC
```

---

### Admin Dashboard
**Frontend**: `admin-dashboard.html`, `admin.html`

| Layer | Endpoint | Method | Key Parameters | SQL Tables | SQL Fields |
|-------|----------|--------|-----------------|------------|------------|
| **API** | `/api/admin/users` | GET | limit, offset, role, status | `Users` | All user data |
| **API** | `/api/admin/apartments` | GET | limit, offset, verified | `Apartments` | All properties |
| **API** | `/api/admin/analytics` | GET | timeframe | `ViewingRequests`, `Payments`, `Notifications` | System metrics |
| **Database** | - | - | - | All tables | Full database access |

**Admin User List Query**:
```sql
SELECT 
  u.id,
  u.email,
  u.firstName,
  u.lastName,
  u.role,
  u.isVerified,
  u.created_at,
  CASE 
    WHEN u.role = 'landlord' THEN (SELECT COUNT(*) FROM Apartments WHERE landlord_id = u.id)
    WHEN u.role = 'tenant' THEN (SELECT COUNT(*) FROM ViewingRequests WHERE applicant_id = u.id)
  END AS activity_count
FROM Users u
ORDER BY u.created_at DESC
OFFSET @offset ROWS FETCH NEXT @limit ROWS ONLY
```

---

## Favorites & Notifications

### Favorites Management
**Frontend**: Part of `apartments-listing.html`, integrated in listing pages

| Layer | Endpoint | Method | Key Parameters | SQL Tables | SQL Fields |
|-------|----------|--------|-----------------|------------|------------|
| **API** | `/api/favorites` | POST | apartment_id | `Favorites` | All columns |
| **API** | `/api/favorites/:apartment_id` | DELETE | apartment_id | `Favorites` | user_id, apartment_id |
| **API** | `/api/favorites` | GET | user_id, limit, offset | `Favorites`, `Apartments` | Saved apartments |
| **Database** | - | - | - | `Favorites` | Insert/delete with UNIQUE constraint |

**Add Favorite**:
```json
{
  "apartment_id": "apt_uuid"
}
```

**Insert Favorite (with UNIQUE constraint)**:
```sql
INSERT INTO Favorites (id, user_id, apartment_id, created_at)
VALUES (NEWID(), @user_id, 'apt_uuid', SYSUTCDATETIME())

-- UNIQUE (user_id, apartment_id) prevents duplicates
-- If exists, return 409 Conflict
```

**Get Favorites Query**:
```sql
SELECT 
  a.*,
  f.created_at AS favorited_at
FROM Favorites f
JOIN Apartments a ON f.apartment_id = a.id
WHERE f.user_id = @user_id
ORDER BY f.created_at DESC
OFFSET @offset ROWS FETCH NEXT @limit ROWS ONLY
```

**Delete Favorite**:
```sql
DELETE FROM Favorites 
WHERE user_id = @user_id AND apartment_id = 'apt_uuid'
```

---

### Notifications Management
**Frontend**: Part of all dashboards, bell icon

| Layer | Endpoint | Method | Key Parameters | SQL Tables | SQL Fields |
|-------|----------|--------|-----------------|------------|------------|
| **API** | `/api/notifications` | GET | user_id, filter (all/unread), type, limit, offset | `Notifications` | All columns |
| **API** | `/api/notifications/:id/read` | POST | notification_id | `Notifications` | is_read field |
| **API** | `/api/notifications/read-all` | POST | user_id | `Notifications` | is_read field (bulk update) |
| **Database** | - | - | - | `Notifications` | Query and update operations |

**Notification Types**:
- `viewing_request` - New viewing request received
- `message` - New message received
- `favorite_apartment` - Apartment you favorited
- `status_change` - Viewing request status changed
- `payment` - Payment processed
- `listing_expiring` - Apartment listing expiring soon

**Get Notifications Query** (with indexes):
```sql
-- Index: (user_id, is_read, created_at DESC) for unread queries
SELECT TOP 20 * FROM Notifications 
WHERE user_id = @user_id AND is_read = 0 
ORDER BY created_at DESC

-- Index: (user_id, type, created_at DESC) for type filtering
SELECT * FROM Notifications 
WHERE user_id = @user_id AND type = 'message' 
ORDER BY created_at DESC 
OFFSET @offset ROWS FETCH NEXT @limit ROWS ONLY
```

**Mark Single as Read**:
```sql
UPDATE Notifications SET is_read = 1, updated_at = SYSUTCDATETIME()
WHERE id = 'notif_uuid' AND user_id = @user_id
```

**Mark All as Read**:
```sql
UPDATE Notifications SET is_read = 1, updated_at = SYSUTCDATETIME()
WHERE user_id = @user_id AND is_read = 0
```

---

## Payments & Reviews

### Payment Processing
**Frontend**: `paypal-checkout.html`

| Layer | Endpoint | Method | Key Parameters | SQL Tables | SQL Fields |
|-------|----------|--------|-----------------|------------|------------|
| **API** | `/api/payment/process` | POST | amount, type (listing, service) | `Payments` | All payment fields |
| **API** | `/api/payment/webhook` | POST | paypal_id, status | `Payments` | Update payment status |
| **API** | `/api/payment/status` | GET | payment_id | `Payments` | Payment status |
| **Database** | - | - | - | `Payments` | Insert and update operations |

**Process Payment**:
```json
{
  "amount": 19.99,
  "currency": "EUR",
  "type": "listing_fee",
  "description": "Apartment listing for 30 days"
}
```

**Payment Insert**:
```sql
INSERT INTO Payments (id, user_id, amount, status, transaction_type, created_at)
VALUES (NEWID(), @user_id, 19.99, 'pending', 'listing_fee', SYSUTCDATETIME())
```

**PayPal Webhook Update**:
```sql
UPDATE Payments 
SET paypal_id = 'paypal_transaction_id', status = 'completed', updated_at = SYSUTCDATETIME()
WHERE id = 'payment_uuid' AND status = 'pending'

-- Trigger notification
INSERT INTO Notifications (id, user_id, type, title, message, created_at)
VALUES (NEWID(), @user_id, 'payment', 'Payment Successful', 'Your payment has been processed', SYSUTCDATETIME())
```

---

### Reviews System
**Frontend**: Embedded in apartment detail pages, landlord dashboard

| Layer | Endpoint | Method | Key Parameters | SQL Tables | SQL Fields |
|-------|----------|--------|-----------------|------------|------------|
| **API** | `/api/reviews` | POST | apartment_id, rating, comment | `Reviews` | All review fields |
| **API** | `/api/reviews` | GET | apartment_id, limit | `Reviews`, `Users` | Apartment reviews |
| **Database** | - | - | - | `Reviews` | Insert and query operations |

**Create Review**:
```json
{
  "apartment_id": "apt_uuid",
  "rating": 5,
  "comment": "Great apartment, excellent landlord!"
}
```

**Review Insert**:
```sql
INSERT INTO Reviews (id, reviewer_id, apartment_id, rating, comment, created_at)
VALUES (NEWID(), @user_id, 'apt_uuid', 5, 'Great apartment...', SYSUTCDATETIME())

-- Update apartment average rating
UPDATE Apartments 
SET avg_rating = (SELECT AVG(rating) FROM Reviews WHERE apartment_id = 'apt_uuid')
WHERE id = 'apt_uuid'
```

**Get Reviews Query**:
```sql
SELECT 
  r.*,
  u.firstName,
  u.lastName
FROM Reviews r
JOIN Users u ON r.reviewer_id = u.id
WHERE r.apartment_id = @apartment_id
ORDER BY r.created_at DESC
OFFSET 0 ROWS FETCH NEXT 10 ROWS ONLY
```

---

## Database Tables Reference

### Core Tables (with Schema Definitions)

#### Users Table
```sql
CREATE TABLE [Users] (
  [id] UNIQUEIDENTIFIER PRIMARY KEY DEFAULT NEWID(),
  [email] NVARCHAR(255) NOT NULL UNIQUE,
  [password_hash] NVARCHAR(255) NOT NULL,
  [firstName] NVARCHAR(100) NOT NULL,
  [lastName] NVARCHAR(100) NOT NULL,
  [phone] NVARCHAR(20),
  [role] NVARCHAR(20) NOT NULL CHECK (role IN ('tenant', 'landlord', 'admin')),
  [isVerified] BIT NOT NULL DEFAULT 0,
  [profileImage] NVARCHAR(MAX),
  [created_at] DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME(),
  [updated_at] DATETIME2
);

CREATE INDEX IX_Users_Email ON [Users]([email]);
CREATE INDEX IX_Users_Role ON [Users]([role]);
```

#### Apartments Table
```sql
CREATE TABLE [Apartments] (
  [id] UNIQUEIDENTIFIER PRIMARY KEY DEFAULT NEWID(),
  [landlord_id] UNIQUEIDENTIFIER NOT NULL,
  [title] NVARCHAR(200) NOT NULL,
  [description] NVARCHAR(MAX),
  [address] NVARCHAR(255) NOT NULL,
  [city] NVARCHAR(100) NOT NULL,
  [postalCode] NVARCHAR(10),
  [country] NVARCHAR(100),
  [price] DECIMAL(10, 2) NOT NULL,
  [rooms] INT NOT NULL,
  [bathrooms] DECIMAL(3, 1),
  [squareMeters] DECIMAL(10, 2),
  [furnished] BIT NOT NULL DEFAULT 0,
  [pet_friendly] BIT NOT NULL DEFAULT 0,
  [images] NVARCHAR(MAX),  -- JSON array
  [amenities] NVARCHAR(MAX),  -- JSON array
  [available_from] DATE,
  [verified] BIT NOT NULL DEFAULT 0,
  [avg_rating] DECIMAL(3, 2),
  [created_at] DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME(),
  [updated_at] DATETIME2,
  FOREIGN KEY ([landlord_id]) REFERENCES [Users]([id]) ON DELETE CASCADE
);

CREATE INDEX IX_Apartments_City ON [Apartments]([city]);
CREATE INDEX IX_Apartments_Price ON [Apartments]([price]);
CREATE INDEX IX_Apartments_Rooms ON [Apartments]([rooms]);
CREATE INDEX IX_Apartments_LandlordId ON [Apartments]([landlord_id]);
```

#### ViewingRequests Table
```sql
CREATE TABLE [ViewingRequests] (
  [id] UNIQUEIDENTIFIER PRIMARY KEY DEFAULT NEWID(),
  [applicant_id] UNIQUEIDENTIFIER NOT NULL,
  [apartment_id] UNIQUEIDENTIFIER NOT NULL,
  [landlord_id] UNIQUEIDENTIFIER NOT NULL,
  [viewing_date] DATETIME2 NOT NULL,
  [status] NVARCHAR(20) NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected', 'completed')),
  [notes] NVARCHAR(MAX),
  [created_at] DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME(),
  [updated_at] DATETIME2,
  FOREIGN KEY ([applicant_id]) REFERENCES [Users]([id]) ON DELETE CASCADE,
  FOREIGN KEY ([apartment_id]) REFERENCES [Apartments]([id]) ON DELETE CASCADE,
  FOREIGN KEY ([landlord_id]) REFERENCES [Users]([id]) ON DELETE CASCADE
);

CREATE INDEX IX_ViewingRequests_ApplicantId ON [ViewingRequests]([applicant_id]);
CREATE INDEX IX_ViewingRequests_ApartmentId ON [ViewingRequests]([apartment_id]);
CREATE INDEX IX_ViewingRequests_LandlordId ON [ViewingRequests]([landlord_id]);
CREATE INDEX IX_ViewingRequests_Status ON [ViewingRequests]([status]);
```

#### ApplicantProfiles Table
```sql
CREATE TABLE [ApplicantProfiles] (
  [id] UNIQUEIDENTIFIER PRIMARY KEY DEFAULT NEWID(),
  [user_id] UNIQUEIDENTIFIER NOT NULL UNIQUE,
  [employment_status] NVARCHAR(50),  -- employed, self-employed, student, etc.
  [monthly_income] DECIMAL(10, 2),
  [desired_price_range] NVARCHAR(50),
  [desired_rooms] INT,
  [move_in_date] DATE,
  [occupation] NVARCHAR(100),
  [preferences] NVARCHAR(MAX),  -- JSON array
  [created_at] DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME(),
  [updated_at] DATETIME2,
  FOREIGN KEY ([user_id]) REFERENCES [Users]([id]) ON DELETE CASCADE
);

CREATE INDEX IX_ApplicantProfiles_UserId ON [ApplicantProfiles]([user_id]);
```

#### Landlords Table
```sql
CREATE TABLE [Landlords] (
  [id] UNIQUEIDENTIFIER PRIMARY KEY DEFAULT NEWID(),
  [user_id] UNIQUEIDENTIFIER NOT NULL UNIQUE,
  [company_name] NVARCHAR(255),
  [tax_id] NVARCHAR(50),
  [bank_account] NVARCHAR(255),
  [verified] BIT NOT NULL DEFAULT 0,
  [created_at] DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME(),
  [updated_at] DATETIME2,
  FOREIGN KEY ([user_id]) REFERENCES [Users]([id]) ON DELETE CASCADE
);

CREATE INDEX IX_Landlords_UserId ON [Landlords]([user_id]);
```

#### Favorites Table
```sql
CREATE TABLE [Favorites] (
  [id] UNIQUEIDENTIFIER PRIMARY KEY DEFAULT NEWID(),
  [user_id] UNIQUEIDENTIFIER NOT NULL,
  [apartment_id] UNIQUEIDENTIFIER NOT NULL,
  [created_at] DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME(),
  FOREIGN KEY ([user_id]) REFERENCES [Users]([id]) ON DELETE CASCADE,
  FOREIGN KEY ([apartment_id]) REFERENCES [Apartments]([id]) ON DELETE CASCADE,
  UNIQUE ([user_id], [apartment_id])
);

CREATE INDEX IX_Favorites_UserId ON [Favorites]([user_id]);
CREATE INDEX IX_Favorites_UserIdDate ON [Favorites]([user_id], [created_at] DESC);
```

#### Notifications Table
```sql
CREATE TABLE [Notifications] (
  [id] UNIQUEIDENTIFIER PRIMARY KEY DEFAULT NEWID(),
  [user_id] UNIQUEIDENTIFIER NOT NULL,
  [type] NVARCHAR(50) NOT NULL,  -- viewing_request, message, favorite_apartment, etc.
  [title] NVARCHAR(200) NOT NULL,
  [message] NVARCHAR(1000) NOT NULL,
  [link_url] NVARCHAR(500),
  [is_read] BIT NOT NULL DEFAULT 0,
  [created_at] DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME(),
  FOREIGN KEY ([user_id]) REFERENCES [Users]([id]) ON DELETE CASCADE
);

CREATE INDEX IX_Notifications_UserId ON [Notifications]([user_id]);
CREATE INDEX IX_Notifications_UnreadQuery ON [Notifications]([user_id], [is_read], [created_at] DESC);
CREATE INDEX IX_Notifications_TypeFilter ON [Notifications]([user_id], [type], [created_at] DESC);
```

#### Messages Table
```sql
CREATE TABLE [Messages] (
  [id] UNIQUEIDENTIFIER PRIMARY KEY DEFAULT NEWID(),
  [sender_id] UNIQUEIDENTIFIER NOT NULL,
  [recipient_id] UNIQUEIDENTIFIER NOT NULL,
  [apartment_id] UNIQUEIDENTIFIER,  -- Optional context
  [content] NVARCHAR(2000) NOT NULL,
  [is_read] BIT NOT NULL DEFAULT 0,
  [created_at] DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME(),
  [updated_at] DATETIME2,
  FOREIGN KEY ([sender_id]) REFERENCES [Users]([id]) ON DELETE CASCADE,
  FOREIGN KEY ([recipient_id]) REFERENCES [Users]([id]) ON DELETE CASCADE,
  FOREIGN KEY ([apartment_id]) REFERENCES [Apartments]([id]) ON DELETE SET NULL
);

CREATE INDEX IX_Messages_Conversation ON [Messages]([sender_id], [recipient_id], [created_at] DESC);
CREATE INDEX IX_Messages_Inbox ON [Messages]([recipient_id], [is_read], [created_at] DESC);
CREATE INDEX IX_Messages_Thread ON [Messages]([recipient_id], [sender_id], [created_at] DESC);
```

#### Reviews Table
```sql
CREATE TABLE [Reviews] (
  [id] UNIQUEIDENTIFIER PRIMARY KEY DEFAULT NEWID(),
  [reviewer_id] UNIQUEIDENTIFIER NOT NULL,
  [apartment_id] UNIQUEIDENTIFIER NOT NULL,
  [rating] INT NOT NULL CHECK (rating BETWEEN 1 AND 5),
  [comment] NVARCHAR(1000),
  [created_at] DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME(),
  FOREIGN KEY ([reviewer_id]) REFERENCES [Users]([id]) ON DELETE CASCADE,
  FOREIGN KEY ([apartment_id]) REFERENCES [Apartments]([id]) ON DELETE CASCADE
);

CREATE INDEX IX_Reviews_ApartmentId ON [Reviews]([apartment_id]);
CREATE INDEX IX_Reviews_ReviewerId ON [Reviews]([reviewer_id]);
```

#### Payments Table
```sql
CREATE TABLE [Payments] (
  [id] UNIQUEIDENTIFIER PRIMARY KEY DEFAULT NEWID(),
  [user_id] UNIQUEIDENTIFIER NOT NULL,
  [amount] DECIMAL(10, 2) NOT NULL,
  [currency] NVARCHAR(3) DEFAULT 'EUR',
  [status] NVARCHAR(20) NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'processing', 'completed', 'failed', 'refunded')),
  [paypal_id] NVARCHAR(255),
  [transaction_type] NVARCHAR(50),  -- listing_fee, service_fee, etc.
  [created_at] DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME(),
  [updated_at] DATETIME2,
  FOREIGN KEY ([user_id]) REFERENCES [Users]([id]) ON DELETE CASCADE
);

CREATE INDEX IX_Payments_UserId ON [Payments]([user_id]);
CREATE INDEX IX_Payments_Status ON [Payments]([status]);
```

---

## Summary: Frontend → API → Database Mapping

### Quick Reference Table

| Feature | Frontend Pages | API Endpoints | Database Tables | Key Fields |
|---------|----------------|---------------|-----------------|-----------|
| **Authentication** | login.html, register.html | `/api/auth` | Users | email, password_hash, role |
| **Apartments** | apartments-listing.html, add-property.html | `/api/apartments` | Apartments | city, price, rooms, landlord_id |
| **Search** | advanced-search.html | `/api/advanced-search` | Apartments | All columns + filters |
| **Viewing Requests** | viewing-request.html | `/api/viewing-requests` | ViewingRequests | applicant_id, apartment_id, status |
| **Messages** | chat.html | `/api/messages` | Messages | sender_id, recipient_id, content |
| **Favorites** | apartments-listing.html | `/api/favorites` | Favorites | user_id, apartment_id |
| **Notifications** | All dashboards | `/api/notifications` | Notifications | user_id, type, is_read |
| **Reviews** | offer.html | `/api/reviews` | Reviews | apartment_id, rating, comment |
| **Payments** | paypal-checkout.html | `/api/payment` | Payments | user_id, amount, status |
| **User Profiles** | applicant-dashboard.html, landlord-dashboard.html | `/api/user` | Users, ApplicantProfiles, Landlords | All user fields |

---

## API Response Format Standard

All API endpoints follow this standard response format:

```json
{
  "success": true|false,
  "data": {},  // Actual response data
  "error": "Error message if success=false",
  "timestamp": "2026-02-12T10:00:00Z"
}
```

## Notes

- All timestamps use `DATETIME2` and `SYSUTCDATETIME()` for UTC consistency
- All IDs use `UNIQUEIDENTIFIER` (UUID) format
- Foreign keys use `ON DELETE CASCADE` or `ON DELETE SET NULL` as appropriate
- Indexes are documented with query patterns they support
- Schema follows schema-as-contract pattern for type safety
- JWT tokens used for API authentication

---

**Document Version**: 1.0
**Last Updated**: February 12, 2026
**Status**: Production-ready for Phase 6 implementation
