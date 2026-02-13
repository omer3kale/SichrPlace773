# SichrPlace - Complete Development Roadmap

> Structured roadmap for GitHub Copilot + Claude Haiku 4.5 integration  
> Self-hosted MSSQL | GitHub Pages | Zero external hosting dependencies
***NO EMOJIS IN CODE!!!***
---

## 🎨 Design System


<context>
SichrPlace is a remote apartment viewing platform targeting students and young professionals in Aachen, Germany. The brand communicates **trust, professionalism, and warmth** through a modern blue-based color palette with soft accents.
</context>

### Color Palette

**Primary Blue (#2563EB - blue-600)**
- Primary buttons, links, active states
- Navigation highlights
- Trust indicators (verified badges)

**Lighter Blue Shades (backgrounds, hover states)**
- `#EFF6FF` - Page backgrounds, very light tint
- `#DBEAFE` - Card backgrounds, light blue
- `#93C5FD` - Soft blue hover states
- `#60A5FA` - Secondary button hover

**Darker Blue Shades (text, emphasis, active)**
- `#1D4ED8` - Primary button hover, headings
- `#1E40AF` - Deep blue, strong emphasis
- `#1E293B` - Almost navy, high-contrast text

**Secondary/Accent Colors**
- Gray 50: `#F9FAFB` - Background layers
- Gray 200: `#E5E7EB` - Borders, dividers
- Gray 800: `#1F2937` - Body text
- Emerald 500: `#10B981` - Success states (payment confirmed, verified)
- Amber 500: `#F59E0B` - Warning states (pending, requires action)
- Orange 500: `#F97316` - CTAs, featured apartments
- Red 500: `#EF4444` - Error states, overdue payments

**Derived Component Colors**
- `#b1c7f8` - Very light blue tint (backgrounds)
- `#82a6f4` - Light blue (secondary elements)
- `#5484ef` - Mid blue (icons, badges)
- `#134cca` - Dark blue (active links)
- `#0e3b9c` - Deeper blue (pressed states)
- `#0a296d` - Navy (footer, contrast text)

### Typography

**Headings**
- Font: `Poppins` or `Inter`
- Weights: 600 (semibold) for H1-H3, 500 (medium) for H4-H6
- Letter spacing: -0.01em (tight)

**Body Text**
- Font: `Inter` or `Roboto`
- Base size: 16px (1rem)
- Line height: 1.6 (comfortable reading)
- Weight: 400 (normal), 500 (emphasis)

**Small Text / Labels**
- Font: Same as body
- Size: 14px (0.875rem)
- Weight: 400 (normal), 500 (labels)

**Optional Personality**
- `DM Sans` or `Manrope` for branding headers only

---

## 🏗️ Tech Stack

<context>
The application is self-hosted to maintain full control over data and costs. GitHub Pages serves static frontend files, while a self-hosted Node.js backend connects to MSSQL for persistence. PayPal processes payments, Gmail SMTP handles transactional emails, and Google Maps provides location services.
</context>

### Frontend
- **Framework:** SvelteKit (static adapter for GitHub Pages)
- **Styling:** Tailwind CSS with custom blue design tokens
- **Maps:** Google Maps JavaScript API
- **Forms:** Native Svelte bindings + Zod validation
- **State:** Svelte stores (auth, notifications, cart)
- **Deployment:** GitHub Pages (static build via `adapter-static`)

### Backend
- **Runtime:** Node.js 20.x LTS
- **Framework:** Express.js
- **Database:** Self-hosted MSSQL (SQL Server 2022)
- **ORM:** None (use `mssql` package with parameterized queries)
- **Auth:** JWT tokens (HTTP-only cookies, 7-day expiry)
- **File Storage:** Local filesystem with CDN-like serving via Express static middleware
- **Email:** Nodemailer + Gmail SMTP
- **Payments:** PayPal REST API (orders + capture + webhooks)
- **Deployment:** Self-hosted VPS (e.g., Hetzner, DigitalOcean)

### External Services
- **PayPal:** Payment processing (viewing fees, escrow later)
- **Gmail SMTP:** Transactional emails (verification, confirmations, reports)

---

## 📋 Copilot Context Engineering Prompts

**NEW:** See [COPILOT-CONTEXT-PROMPTS.md](../COPILOT-CONTEXT-PROMPTS.md) for self-contained, structured prompts designed for Copilot (or other AI tools) to generate SvelteKit frontend code that strictly adheres to your frozen backend/SQL contracts.

**What's Included:**
- **Prompt #0**: Global Frontend Context (paste once per session)
- **Prompt #1**: Landing + Search Results Pages
- **Prompt #2**: Apartment Detail + Favorites + Viewing Request
- **Prompt #3**: Authentication (Login + Register)
- **Prompt #4**: Profile + Matching Recommendations
- **Prompt #5**: Messages + Notifications
- **Prompt #6**: Favorites Listing Page
- **Prompt #7**: Layout Components (Header + Footer)

**How to Use:**
1. Copy the entire `<context>...<task>` block for the feature you want
2. Paste into Copilot chat
3. Review and paste generated code directly into your project
4. All prompts reference your frozen backend contracts → guaranteed consistency

**Key Reference Docs:**
- [FRONTEND-API-SQL-MAPPING.md](./FRONTEND-API-SQL-MAPPING.md) - Page-level API/SQL contracts
- [ARCHITECTURE-COMPLETE-GUIDE.md](./ARCHITECTURE-COMPLETE-GUIDE.md) - Full-stack mapping
- [WORKSPACE-DIAGRAMS-GUIDE.md](./WORKSPACE-DIAGRAMS-GUIDE.md) - Architecture diagrams
- **Google Maps:** Geocoding, map display, directions

### Development Tools
- **AI Assistants:** GitHub Copilot + Claude Haiku 4.5 (via VS Code extension)
- **Version Control:** Git + GitHub
- **Linting:** ESLint (Svelte + Node) + Prettier
- **Testing:** Vitest (unit) + Playwright (E2E)

---

## 📊 Database Schema (MSSQL)

<task>
Create the following MSSQL schema with proper relationships, indexes, and constraints. Use `UNIQUEIDENTIFIER` for IDs (not `UUID` type, as MSSQL uses GUID). Ensure all timestamps are `DATETIME2(7)` for precision. Add foreign key constraints with `ON DELETE CASCADE` where appropriate.
</task>

<format>
Provide SQL DDL statements in a single migration file `001_initial_schema.sql`. Include comments explaining each table's purpose. Use consistent naming: `snake_case` for columns, `PascalCase` for table names.
</format>

### Core Tables

```sql
-- Users (tenants + landlords + admins)
CREATE TABLE Users (
    id UNIQUEIDENTIFIER PRIMARY KEY DEFAULT NEWID(),
    email NVARCHAR(255) UNIQUE NOT NULL,
    username NVARCHAR(100) UNIQUE NOT NULL,
    password_hash NVARCHAR(255) NOT NULL,
    role NVARCHAR(20) CHECK (role IN ('tenant', 'landlord', 'admin')) NOT NULL DEFAULT 'tenant',
    email_verified BIT DEFAULT 0,
    phone NVARCHAR(20),
    avatar_url NVARCHAR(500),
    created_at DATETIME2(7) DEFAULT GETUTCDATE(),
    updated_at DATETIME2(7) DEFAULT GETUTCDATE()
);

-- Apartments (listings by landlords)
CREATE TABLE Apartments (
    id UNIQUEIDENTIFIER PRIMARY KEY DEFAULT NEWID(),
    owner_id UNIQUEIDENTIFIER NOT NULL FOREIGN KEY REFERENCES Users(id) ON DELETE CASCADE,
    title NVARCHAR(200) NOT NULL,
    description NVARCHAR(MAX),
    address_line NVARCHAR(300) NOT NULL,
    city NVARCHAR(100) NOT NULL,
    postal_code NVARCHAR(20),
    latitude DECIMAL(10, 8),
    longitude DECIMAL(11, 8),
    monthly_rent_eur DECIMAL(10, 2) NOT NULL,
    deposit_eur DECIMAL(10, 2),
    utilities_included BIT DEFAULT 0,
    property_type NVARCHAR(50) CHECK (property_type IN ('shared-room', 'private-room', 'studio', 'apartment')),
    size_sqm INT,
    rooms INT,
    single_beds INT DEFAULT 0,
    double_beds INT DEFAULT 0,
    furnished BIT DEFAULT 0,
    pets_allowed BIT DEFAULT 0,
    is_exchange_offer BIT DEFAULT 0,
    min_stay_days INT,
    move_in_date DATE,
    move_out_date DATE,
    earliest_move_in DATE,
    flexible_timeslot BIT DEFAULT 0,
    has_washing_machine BIT DEFAULT 0,
    has_dryer BIT DEFAULT 0,
    has_dishwasher BIT DEFAULT 0,
    has_tv BIT DEFAULT 0,
    has_lift BIT DEFAULT 0,
    has_kitchen BIT DEFAULT 0,
    has_air_con BIT DEFAULT 0,
    has_wifi BIT DEFAULT 0,
    has_heating BIT DEFAULT 0,
    has_private_bathroom BIT DEFAULT 0,
    wheelchair_accessible BIT DEFAULT 0,
    status NVARCHAR(20) CHECK (status IN ('draft', 'available', 'rented', 'unavailable')) DEFAULT 'available',
    is_active BIT DEFAULT 1,
    created_at DATETIME2(7) DEFAULT GETUTCDATE(),
    updated_at DATETIME2(7) DEFAULT GETUTCDATE()
);

-- Viewing Requests (core business flow)
CREATE TABLE ViewingRequests (
    id UNIQUEIDENTIFIER PRIMARY KEY DEFAULT NEWID(),
    apartment_id UNIQUEIDENTIFIER NOT NULL FOREIGN KEY REFERENCES Apartments(id) ON DELETE CASCADE,
    requester_id UNIQUEIDENTIFIER NOT NULL FOREIGN KEY REFERENCES Users(id),
    preferred_date DATETIME2(7),
    questions NVARCHAR(MAX),
    status NVARCHAR(20) CHECK (status IN ('pending', 'paid', 'assigned', 'scheduled', 'completed', 'cancelled', 'rejected', 'interested', 'not_interested', 'contracted')) DEFAULT 'pending',
    payment_status NVARCHAR(20) CHECK (payment_status IN ('pending', 'completed', 'failed', 'cancelled', 'refunded')) DEFAULT 'pending',
    viewer_assigned_id UNIQUEIDENTIFIER FOREIGN KEY REFERENCES Users(id),
    viewing_date DATETIME2(7),
    video_url NVARCHAR(500),
    report_text NVARCHAR(MAX),
    created_at DATETIME2(7) DEFAULT GETUTCDATE(),
    updated_at DATETIME2(7) DEFAULT GETUTCDATE()
);

-- Payments (linked to viewing requests)
CREATE TABLE Payments (
    id UNIQUEIDENTIFIER PRIMARY KEY DEFAULT NEWID(),
    viewing_request_id UNIQUEIDENTIFIER UNIQUE FOREIGN KEY REFERENCES ViewingRequests(id) ON DELETE CASCADE,
    paypal_order_id NVARCHAR(100),
    paypal_capture_id NVARCHAR(100),
    amount_eur DECIMAL(10, 2) NOT NULL,
    status NVARCHAR(20) CHECK (status IN ('pending', 'completed', 'failed', 'cancelled', 'refunded')) DEFAULT 'pending',
    paid_at DATETIME2(7),
    created_at DATETIME2(7) DEFAULT GETUTCDATE()
);

-- Favorites (tenant bookmarks)
CREATE TABLE Favorites (
    id UNIQUEIDENTIFIER PRIMARY KEY DEFAULT NEWID(),
    user_id UNIQUEIDENTIFIER NOT NULL FOREIGN KEY REFERENCES Users(id) ON DELETE CASCADE,
    apartment_id UNIQUEIDENTIFIER NOT NULL FOREIGN KEY REFERENCES Apartments(id) ON DELETE CASCADE,
    created_at DATETIME2(7) DEFAULT GETUTCDATE(),
    UNIQUE (user_id, apartment_id)
);

-- Reviews (tenant reviews of apartments)
CREATE TABLE Reviews (
    id UNIQUEIDENTIFIER PRIMARY KEY DEFAULT NEWID(),
    apartment_id UNIQUEIDENTIFIER NOT NULL FOREIGN KEY REFERENCES Apartments(id) ON DELETE CASCADE,
    reviewer_id UNIQUEIDENTIFIER NOT NULL FOREIGN KEY REFERENCES Users(id),
    rating INT CHECK (rating BETWEEN 1 AND 5) NOT NULL,
    title NVARCHAR(100),
    comment NVARCHAR(1000),
    status NVARCHAR(20) CHECK (status IN ('pending', 'approved', 'rejected')) DEFAULT 'pending',
    created_at DATETIME2(7) DEFAULT GETUTCDATE(),
    updated_at DATETIME2(7) DEFAULT GETUTCDATE(),
    UNIQUE (apartment_id, reviewer_id)
);

-- Messages (conversations between users)
CREATE TABLE Messages (
    id UNIQUEIDENTIFIER PRIMARY KEY DEFAULT NEWID(),
    sender_id UNIQUEIDENTIFIER NOT NULL FOREIGN KEY REFERENCES Users(id),
    recipient_id UNIQUEIDENTIFIER NOT NULL FOREIGN KEY REFERENCES Users(id),
    apartment_id UNIQUEIDENTIFIER FOREIGN KEY REFERENCES Apartments(id) ON DELETE SET NULL,
    content NVARCHAR(MAX) NOT NULL,
    attachment_url NVARCHAR(500),
    is_read BIT DEFAULT 0,
    created_at DATETIME2(7) DEFAULT GETUTCDATE()
);

-- Notifications (in-app notifications)
CREATE TABLE Notifications (
    id UNIQUEIDENTIFIER PRIMARY KEY DEFAULT NEWID(),
    user_id UNIQUEIDENTIFIER NOT NULL FOREIGN KEY REFERENCES Users(id) ON DELETE CASCADE,
    type NVARCHAR(50) NOT NULL,
    title NVARCHAR(200) NOT NULL,
    message NVARCHAR(500),
    link_url NVARCHAR(500),
    is_read BIT DEFAULT 0,
    created_at DATETIME2(7) DEFAULT GETUTCDATE()
);

-- GDPR Requests (data access/erasure)
CREATE TABLE GDPRRequests (
    id UNIQUEIDENTIFIER PRIMARY KEY DEFAULT NEWID(),
    user_id UNIQUEIDENTIFIER NOT NULL FOREIGN KEY REFERENCES Users(id) ON DELETE CASCADE,
    request_type NVARCHAR(50) CHECK (request_type IN ('data_access', 'data_erasure', 'data_rectification', 'processing_objection')) NOT NULL,
    status NVARCHAR(20) CHECK (status IN ('pending', 'in_progress', 'completed', 'rejected')) DEFAULT 'pending',
    notes NVARCHAR(MAX),
    completed_at DATETIME2(7),
    created_at DATETIME2(7) DEFAULT GETUTCDATE()
);

-- Email Logs (track sent emails)
CREATE TABLE EmailLogs (
    id UNIQUEIDENTIFIER PRIMARY KEY DEFAULT NEWID(),
    recipient_email NVARCHAR(255) NOT NULL,
    template_id NVARCHAR(100) NOT NULL,
    subject NVARCHAR(300),
    status NVARCHAR(20) CHECK (status IN ('sent', 'delivered', 'opened', 'clicked', 'bounced', 'failed')) DEFAULT 'sent',
    sent_at DATETIME2(7) DEFAULT GETUTCDATE()
);

-- Indexes for performance
CREATE INDEX idx_apartments_city ON Apartments(city);
CREATE INDEX idx_apartments_owner ON Apartments(owner_id);
CREATE INDEX idx_viewing_requests_apartment ON ViewingRequests(apartment_id);
CREATE INDEX idx_viewing_requests_requester ON ViewingRequests(requester_id);
CREATE INDEX idx_messages_sender ON Messages(sender_id);
CREATE INDEX idx_messages_recipient ON Messages(recipient_id);
CREATE INDEX idx_notifications_user ON Notifications(user_id);
```

---

## 🗺️ Development Phases

<context>
The roadmap is divided into 5 phases, each building on the previous. Phase 1 establishes the foundation (auth, database, apartment search). Phase 2 implements the core viewing request workflow with payments and emails. Phase 3 adds user-facing features (favorites, messages, reviews). Phase 4 introduces landlord admin tools. Phase 5 scales the platform with advanced features (tenant matching, contracts, escrow). Each phase includes specific tasks with dependencies, acceptance criteria, and Copilot prompts.
</context>

---

### **Phase 1: Foundation & Authentication** (Week 1-2)

<task>
Set up the database, implement user authentication (register, login, JWT, email verification), create apartment search with all filters (already partially done), and deploy static frontend to GitHub Pages. Establish validation layer and error handling patterns.
</task>

#### 1.1 Database Setup

**Task:** Create MSSQL database, run schema migration, connect backend.

**Copilot Prompt:**
```
Create a Node.js module `db.js` that:
- Connects to self-hosted MSSQL using `mssql` package
- Uses environment variables for connection (SERVER, DATABASE, USER, PASSWORD, PORT)
- Exports a connection pool for reuse
- Includes error handling with retry logic (3 attempts)
- Logs connection status to console
```

**Acceptance Criteria:**
- [ ] MSSQL instance running on self-hosted server
- [ ] Schema migration `001_initial_schema.sql` executed successfully
- [ ] Backend can connect to database and query `Users` table
- [ ] Connection pool configured with max 20 connections

---

#### 1.2 Input Validation Layer

**Task:** Create reusable validation helpers for query params and request bodies.

**Copilot Prompt:**
```
Create `backend/lib/validators.js` with:

1. parseNumberSafe(value, min, max)
   - Returns null if value is missing, NaN, or outside [min, max]
   - Otherwise returns parsed number
   - Logs warning if invalid

2. parseDateSafe(value)
   - Returns null if value is missing or invalid ISO date
   - Rejects dates before 1900 or after 2100
   - Returns Date object if valid

3. parseEnumSafe(value, allowedValues)
   - Returns null if value not in allowedValues array
   - Case-insensitive matching
   - Logs warning if invalid

4. addDays(date, days)
   - Adds days to Date object, handles month/year boundaries correctly

Include JSDoc comments and unit test examples.
```

**Acceptance Criteria:**
- [ ] All helpers return `null` for invalid input (never throw)
- [ ] `parseNumberSafe` caps at min/max bounds
- [ ] `parseDateSafe` rejects dates outside 1900-2100 range
- [ ] `addDays` works correctly across month/year boundaries

---

#### 1.3 User Registration

**Task:** `POST /api/auth/register` endpoint with email verification.

**Copilot Prompt:**
```
Implement POST /api/auth/register in `routes/auth.js`:

Input (JSON):
- email (required, valid email format)
- username (required, 3-30 chars, alphanumeric + underscore)
- password (required, min 8 chars, must include number + uppercase)
- role (optional, default 'tenant', allowed: 'tenant', 'landlord')

Logic:
1. Validate input with Zod schema
2. Check if email or username already exists (409 if duplicate)
3. Hash password with bcrypt (10 rounds)
4. Insert into Users table with email_verified = 0
5. Generate email verification token (JWT, 24h expiry, payload: { userId, type: 'email_verify' })
6. Send verification email via `emailService.sendVerificationEmail(email, token)`
7. Return 201 { message: 'User created. Check email to verify.' }

Error handling:
- 400 for validation errors
- 409 for duplicate email/username
- 500 for database errors
```

**Acceptance Criteria:**
- [ ] Duplicate email returns 409
- [ ] Weak password returns 400 with specific message
- [ ] User created in database with `email_verified = 0`
- [ ] Verification email sent with 24h token
- [ ] Password never logged or returned in response

---

#### 1.4 Email Verification

**Task:** `GET /api/auth/verify?token=xxx` endpoint.

**Copilot Prompt:**
```
Implement GET /api/auth/verify in `routes/auth.js`:

Query params:
- token (required, JWT string)

Logic:
1. Verify JWT signature and expiry
2. Extract userId from payload
3. Update Users SET email_verified = 1 WHERE id = userId
4. Return 200 { message: 'Email verified successfully' }

Error handling:
- 401 if token expired or invalid
- 404 if user not found
- 400 if already verified (idempotent)

Redirect to frontend /login page with success message.
```

**Acceptance Criteria:**
- [ ] Valid token sets `email_verified = 1`
- [ ] Expired token returns 401
- [ ] Already verified user returns 200 (idempotent)
- [ ] Frontend receives success message and redirects to login

---

#### 1.5 User Login

**Task:** `POST /api/auth/login` endpoint with JWT issuance.

**Copilot Prompt:**
```
Implement POST /api/auth/login in `routes/auth.js`:

Input (JSON):
- email (required)
- password (required)

Logic:
1. Find user by email
2. Check if email_verified = 1 (403 if not verified)
3. Compare password with bcrypt
4. Generate JWT with payload: { userId, role }, secret from env, 7-day expiry
5. Set JWT in HTTP-only cookie named 'auth_token', secure flag, sameSite: 'strict'
6. Return 200 { user: { id, email, username, role } }

Error handling:
- 401 for wrong password or user not found
- 403 for unverified email
```

**Acceptance Criteria:**
- [ ] Valid credentials return JWT in HTTP-only cookie
- [ ] Unverified email returns 403 with clear message
- [ ] Wrong password returns 401 (no hint which field is wrong)
- [ ] JWT expires in 7 days
- [ ] Cookie has `httpOnly`, `secure`, `sameSite: strict` flags

---

#### 1.6 Auth Middleware

**Task:** Protect routes with JWT verification middleware.

**Copilot Prompt:**
```
Create `middleware/authMiddleware.js`:

1. authenticateToken(req, res, next)
   - Read JWT from cookie 'auth_token'
   - Verify signature and expiry
   - Decode payload and attach to req.user = { userId, role }
   - Call next() if valid
   - Return 401 if missing or invalid

2. requireRole(role)
   - Returns middleware that checks req.user.role === role
   - Return 403 if role mismatch

Usage:
app.get('/api/favorites', authenticateToken, (req, res) => { ... })
app.get('/api/admin/users', authenticateToken, requireRole('admin'), (req, res) => { ... })
```

**Acceptance Criteria:**
- [ ] Missing token returns 401
- [ ] Expired token returns 401
- [ ] Valid token attaches `req.user` with userId and role
- [ ] `requireRole('admin')` returns 403 for non-admin users

---

#### 1.7 Password Reset Flow

**Task:** `POST /api/auth/forgot-password` and `POST /api/auth/reset-password` endpoints.

**Copilot Prompt:**
```
Implement password reset:

POST /api/auth/forgot-password
- Input: { email }
- Logic:
  1. Find user by email (silent success if not found, for security)
  2. Generate reset token (JWT, 1h expiry, payload: { userId, type: 'password_reset' })
  3. Send email with reset link: https://yoursite.com/reset-password?token=xxx
  4. Return 200 { message: 'If email exists, reset link sent' }

POST /api/auth/reset-password
- Input: { token, newPassword }
- Logic:
  1. Verify token signature and expiry
  2. Extract userId
  3. Validate newPassword strength
  4. Hash newPassword with bcrypt
  5. Update Users SET password_hash WHERE id = userId
  6. Return 200 { message: 'Password reset successful' }

Error handling:
- 401 for expired/invalid token
- 400 for weak password
```

**Acceptance Criteria:**
- [ ] Reset email sent only if user exists (silent failure for non-existent emails)
- [ ] Token expires in 1 hour
- [ ] New password must meet strength requirements
- [ ] Old token becomes invalid after password reset

---

#### 1.8 Apartment Search API Hardening

**Task:** Apply validation layer to existing `/api/apartments` search endpoint.

**Copilot Prompt:**
```
Refactor GET /api/apartments in `routes/apartments.js`:

1. Import validators from `lib/validators.js`
2. Apply parseNumberSafe to pmin, pmax, r, sb, db (min 0, max 10000 for prices, max 50 for rooms/beds)
3. Apply parseDateSafe to mvid, mvod, emvid
4. Apply parseEnumSafe to pt (allowed: shared-room, private-room, studio, apartment)
5. Log warning if any param is invalid and ignored
6. Return existing DTO shape: { results: [], soft: boolean }

Ensure null checks: if parseNumberSafe returns null, skip that filter.
```

**Acceptance Criteria:**
- [ ] Invalid `pmin` (e.g., "abc") is silently ignored and logged
- [ ] Out-of-range `rooms` (e.g., 100) is capped or ignored
- [ ] Invalid date format returns empty results or soft fallback
- [ ] Endpoint never crashes from bad input

---

#### 1.9 Response DTO Layer

**Task:** Create `toSearchResultDTO` function for apartment search results.

**Copilot Prompt:**
```
Create `backend/lib/dto.js`:

export function toSearchResultDTO(apartment) {
  return {
    id: apartment.id,
    title: apartment.title,
    addressLine: apartment.address_line,
    city: apartment.city,
    monthlyRentEUR: apartment.monthly_rent_eur,
    rooms: apartment.rooms,
    propertyType: apartment.property_type,
    furnished: apartment.furnished,
    petsAllowed: apartment.pets_allowed,
    availableFrom: apartment.flexible_timeslot && apartment.earliest_move_in 
      ? apartment.earliest_move_in 
      : apartment.move_in_date,
    availableUntil: apartment.move_out_date,
    flexibleDates: apartment.flexible_timeslot
  };
}

Use this in GET /api/apartments response:
res.json({ results: apartments.map(toSearchResultDTO), soft: usedSoftFallback });
```

**Acceptance Criteria:**
- [ ] DTO never exposes `owner_id`, `created_at`, `updated_at`, `is_active`
- [ ] `availableFrom` correctly picks `earliest_move_in` for flexible listings
- [ ] All search results use DTO shape consistently

---

#### 1.10 Frontend Deployment (GitHub Pages)

**Task:** Configure SvelteKit for static export and deploy to GitHub Pages.

**Copilot Prompt:**
```
Configure SvelteKit for GitHub Pages:

1. Install @sveltejs/adapter-static
2. Update svelte.config.js:
   import adapter from '@sveltejs/adapter-static';
   export default {
     kit: {
       adapter: adapter({
         pages: 'build',
         assets: 'build',
         fallback: 'index.html'
       }),
       paths: {
         base: process.env.NODE_ENV === 'production' ? '/sichrplace' : ''
       }
     }
   };

3. Add .github/workflows/deploy.yml:
   - Trigger on push to main
   - Run `npm run build`
   - Deploy build/ to gh-pages branch

4. Update vite.config.js base path to match GitHub repo name.
```

**Acceptance Criteria:**
- [ ] `npm run build` produces static files in `build/`
- [ ] GitHub Actions workflow deploys to `gh-pages` branch
- [ ] Site accessible at `https://username.github.io/sichrplace`
- [ ] All routes work with client-side routing (fallback to index.html)

---

### **Phase 2: Core Viewing Request Workflow** (Week 3-4)

<task>
Implement the complete viewing request system: apartment detail page, request submission, PayPal payment integration, state machine transitions (pending → assigned → scheduled → approved → completed), and 7 email templates sent at each stage. This is the core revenue-generating flow.
</task>

#### 2.1 Apartment Detail Page (Frontend)

**Task:** Create `/apartment/[id]` route in SvelteKit.

**Copilot Prompt:**
```
Create src/routes/apartment/[id]/+page.svelte:

Load data from GET /api/apartments/:id (returns full apartment details).

Display:
- Photo gallery (carousel with thumbnails)
- Title, address, city
- Price breakdown table (rent, deposit, utilities)
- Amenities grid with icons (use lucide-svelte)
- Availability calendar (mark move-in/move-out dates)
- Google Map embed showing location
- "Request Viewing" button (protected, requires login)

If not logged in, "Request Viewing" button shows "Login to Request Viewing" and redirects to /login.

Use Tailwind CSS with blue theme (#2563EB primary, #EFF6FF backgrounds).
```

**Acceptance Criteria:**
- [ ] Page loads apartment data from API
- [ ] All amenities displayed with icons
- [ ] "Request Viewing" button only active if user logged in
- [ ] Map shows correct location with marker
- [ ] Responsive design (mobile-friendly)

---

#### 2.2 Viewing Request Submission

**Task:** `POST /api/viewing-request` endpoint.

**Copilot Prompt:**
```
Implement POST /api/viewing-request in `routes/viewingRequest.js`:

Protected route (use authenticateToken middleware).

Input (JSON):
- apartmentId (required, GUID)
- preferredDate (required, ISO date string)
- questions (optional, string)

Logic:
1. Validate input
2. Check apartment exists and is available
3. Insert into ViewingRequests with status = 'pending', payment_status = 'pending'
4. Send confirmation email to requester: emailService.sendViewingConfirmation(user.email, { apartmentTitle, preferredDate })
5. Return 201 { id: requestId, status: 'pending', message: 'Request submitted. Payment link will be sent soon.' }

Error handling:
- 404 if apartment not found
- 400 if apartment unavailable
- 401 if not authenticated
```

**Acceptance Criteria:**
- [ ] Request created in database with `status = 'pending'`
- [ ] Confirmation email sent immediately
- [ ] Returns request ID for payment tracking
- [ ] Unauthenticated user returns 401

---

#### 2.3 PayPal Order Creation

**Task:** `POST /api/paypal/create` endpoint.

**Copilot Prompt:**
```
Implement POST /api/paypal/create in `routes/paypal.js`:

Protected route.

Input (JSON):
- viewingRequestId (required, GUID)

Logic:
1. Fetch viewing request from database
2. Check request belongs to authenticated user (403 if not)
3. Check payment_status = 'pending' (400 if already paid)
4. Call PayPal REST API POST /v2/checkout/orders:
   {
     intent: 'CAPTURE',
     purchase_units: [{
       amount: { currency_code: 'EUR', value: '25.00' },
       description: 'SichrPlace Viewing Fee'
     }],
     application_context: {
       return_url: 'https://yoursite.com/payment-success',
       cancel_url: 'https://yoursite.com/payment-cancel'
     }
   }
5. Save paypal_order_id in Payments table
6. Return 200 { orderId: paypalOrderId, approveLink: response.links.find(l => l.rel === 'approve').href }

Error handling:
- 403 if request doesn't belong to user
- 400 if already paid
- 500 if PayPal API fails
```

**Acceptance Criteria:**
- [ ] PayPal order created with EUR 25.00 amount
- [ ] Order ID saved in Payments table
- [ ] Approve link returned to frontend
- [ ] Only request owner can create payment

---

#### 2.4 PayPal Payment Capture

**Task:** `POST /api/paypal/capture` endpoint.

**Copilot Prompt:**
```
Implement POST /api/paypal/capture in `routes/paypal.js`:

Protected route.

Input (JSON):
- orderId (required, PayPal order ID string)

Logic:
1. Fetch payment record by paypal_order_id
2. Check belongs to authenticated user
3. Call PayPal REST API POST /v2/checkout/orders/{orderId}/capture
4. If capture successful:
   - Update Payments SET status = 'completed', paypal_capture_id = captureId, paid_at = NOW()
   - Update ViewingRequests SET payment_status = 'completed', status = 'paid'
   - Send payment confirmation email
5. Return 200 { message: 'Payment successful', captureId }

Error handling:
- 400 if payment already captured
- 403 if order doesn't belong to user
- 500 if PayPal capture fails
```

**Acceptance Criteria:**
- [ ] Payment status updated to `completed`
- [ ] Viewing request status updated to `paid`
- [ ] Payment confirmation email sent
- [ ] Capture ID saved in database

---

#### 2.5 PayPal Webhook Handler

**Task:** `POST /api/paypal/webhook` endpoint for payment events.

**Copilot Prompt:**
```
Implement POST /api/paypal/webhook in `routes/paypal.js`:

Public endpoint (no auth, but verify PayPal signature).

Logic:
1. Verify webhook signature using PayPal SDK
2. Handle event types:
   - PAYMENT.CAPTURE.COMPLETED:
     - Extract capture_id from event data
     - Find Payment by paypal_capture_id
     - Update status = 'completed' if not already
     - Update ViewingRequest status = 'paid'
   - PAYMENT.CAPTURE.DENIED:
     - Update status = 'failed'
3. Return 200 (always, to acknowledge receipt)

Error handling:
- Log all webhook events to EmailLogs or separate table
- Never return 4xx/5xx (causes PayPal retries)
```

**Acceptance Criteria:**
- [ ] Webhook signature verified
- [ ] `PAYMENT.CAPTURE.COMPLETED` updates payment and request status
- [ ] All webhook events logged for debugging
- [ ] Always returns 200 to PayPal

---

#### 2.6 Email Service Setup

**Task:** Create `services/emailService.js` with Nodemailer + Gmail SMTP.

**Copilot Prompt:**
```
Create backend/services/emailService.js:

Use nodemailer with Gmail SMTP:
- Host: smtp.gmail.com
- Port: 587
- Auth: user (Gmail address), pass (app password from env)

Export functions:
1. sendVerificationEmail(email, token)
   - Template: 'verification'
   - Subject: 'Verify your SichrPlace account'
   - Body: HTML with link https://yoursite.com/verify?token={token}

2. sendViewingConfirmation(email, { apartmentTitle, preferredDate })
   - Template: 'viewing_confirmation'
   - Subject: 'Viewing Request Confirmed'
   - Body: "Your request for {apartmentTitle} on {preferredDate} is being processed. Payment link will arrive soon."

3. sendPaymentConfirmation(email, { apartmentTitle, amount })
   - Template: 'payment_confirmation'
   - Subject: 'Payment Received - €{amount}'
   - Body: "Thank you! Your viewing for {apartmentTitle} is confirmed."

4. sendViewingAssigned(email, { apartmentTitle, viewerName, viewingDate })
   - Template: 'viewing_assigned'
   - Subject: 'Your Viewer is Assigned'
   - Body: "{viewerName} will conduct your viewing on {viewingDate}."

5. sendViewingReady(email, { apartmentTitle, videoUrl, reportText })
   - Template: 'viewing_ready'
   - Subject: 'Your Viewing Results are Ready'
   - Body: "Watch video: {videoUrl}. Report: {reportText}. Interested? Reply to this email."

6. sendViewingDidntWorkOut(email, { apartmentTitle })
   - Template: 'viewing_didnt_work_out'
   - Subject: 'Sorry it didn't work out'
   - Body: "We understand {apartmentTitle} wasn't a fit. Here's a code for 2 free viewings: SORRY2X. Use within 30 days."

7. sendPasswordReset(email, token)
   - Template: 'password_reset'
   - Subject: 'Reset Your Password'
   - Body: HTML with link https://yoursite.com/reset-password?token={token}

Log all sent emails to EmailLogs table.
```

**Acceptance Criteria:**
- [ ] All 7 email templates implemented
- [ ] Emails sent via Gmail SMTP
- [ ] HTML templates use brand colors (#2563EB)
- [ ] All emails logged to EmailLogs table
- [ ] Error handling: log failed sends, don't crash

---

#### 2.7 Viewing Request State Transitions

**Task:** Endpoints to transition viewing request through workflow.

**Copilot Prompt:**
```
Implement viewing request state transitions in `routes/viewingRequest.js`:

POST /api/viewing-confirmed
- Protected route (admin or assigned viewer)
- Input: { requestId, viewerId, viewingDate }
- Logic:
  1. Update ViewingRequests SET status = 'assigned', viewer_assigned_id = viewerId, viewing_date = viewingDate
  2. Send email: sendViewingAssigned(requester.email, { ... })
  3. Return 200 { message: 'Viewing confirmed and assigned' }

POST /api/viewing-ready
- Protected route (admin or assigned viewer)
- Input: { requestId, videoUrl, reportText }
- Logic:
  1. Update ViewingRequests SET status = 'completed', video_url = videoUrl, report_text = reportText
  2. Send email: sendViewingReady(requester.email, { ... })
  3. Return 200 { message: 'Viewing results delivered' }

POST /api/viewing-didnt-work-out
- Protected route (requester only)
- Input: { requestId }
- Logic:
  1. Check request belongs to user
  2. Send email: sendViewingDidntWorkOut(user.email, { ... })
  3. Return 200 { message: 'Sorry to hear that. Check your email for 2 free viewings offer.' }

Error handling:
- 403 if unauthorized
- 404 if request not found
- 400 if invalid state transition (e.g., can't mark ready if not paid)
```

**Acceptance Criteria:**
- [ ] State transitions follow flow: pending → paid → assigned → completed
- [ ] Emails sent at each transition
- [ ] Only authorized users can transition states
- [ ] Invalid transitions return 400 with clear error

---

### **Phase 3: User Features & Engagement** (Week 5-6)

<task>
Add favorites, notifications, messages, reviews, and user profile pages. These features increase engagement and retention. Favorites allow tenants to bookmark apartments. Notifications keep users informed of activity. Messages enable tenant-landlord communication. Reviews build trust.
</task>

#### 3.1 Favorites System

**Copilot Prompt:**
```
Implement favorites in `routes/favorites.js`:

POST /api/favorites
- Protected route
- Input: { apartmentId }
- Logic:
  1. Insert into Favorites (user_id, apartment_id)
  2. Handle duplicate gracefully (409 or idempotent)
  3. Return 201 { message: 'Added to favorites' }

DELETE /api/favorites/:apartmentId
- Protected route
- Logic:
  1. Delete from Favorites WHERE user_id = req.user.userId AND apartment_id = :apartmentId
  2. Return 200 { message: 'Removed from favorites' }

GET /api/favorites
- Protected route
- Logic:
  1. Query:
     SELECT a.* FROM Apartments a
     JOIN Favorites f ON a.id = f.apartment_id
     WHERE f.user_id = req.user.userId
     ORDER BY f.created_at DESC
  2. Return 200 { results: apartments.map(toSearchResultDTO) }
```

**Acceptance Criteria:**
- [ ] User can add apartment to favorites
- [ ] Duplicate favorite returns 409 or is idempotent
- [ ] User can remove from favorites
- [ ] GET /api/favorites returns all saved apartments with DTO shape

---

#### 3.2 Notifications System

**Copilot Prompt:**
```
Implement notifications in `routes/notifications.js`:

GET /api/notifications
- Protected route
- Query params: unread (optional, boolean)
- Logic:
  1. Query Notifications WHERE user_id = req.user.userId
  2. If unread=true, add AND is_read = 0
  3. ORDER BY created_at DESC
  4. Return 200 { results: notifications }

POST /api/notifications/:id/read
- Protected route
- Logic:
  1. Update Notifications SET is_read = 1 WHERE id = :id AND user_id = req.user.userId
  2. Return 200 { message: 'Marked as read' }

POST /api/notifications/read-all
- Protected route
- Logic:
  1. Update Notifications SET is_read = 1 WHERE user_id = req.user.userId
  2. Return 200 { message: 'All marked as read' }

Helper function: createNotification(userId, type, title, message, linkUrl)
- Insert into Notifications
- Called from other services (e.g., when viewing request status changes)
```

**Acceptance Criteria:**
- [ ] User can fetch all notifications
- [ ] User can filter by unread
- [ ] User can mark single notification as read
- [ ] User can mark all as read
- [ ] Notifications created automatically when viewing request changes status

---

#### 3.3 Messaging System

**Copilot Prompt:**
```
Implement messaging in `routes/messages.js`:

GET /api/messages/conversations
- Protected route
- Logic:
  1. Query distinct conversations (group by sender/recipient pairs):
     SELECT DISTINCT
       CASE WHEN sender_id = req.user.userId THEN recipient_id ELSE sender_id END as other_user_id,
       MAX(created_at) as last_message_at
     FROM Messages
     WHERE sender_id = req.user.userId OR recipient_id = req.user.userId
     GROUP BY other_user_id
     ORDER BY last_message_at DESC
  2. For each other_user_id, fetch user details
  3. Return 200 { conversations: [{ userId, username, lastMessageAt }] }

GET /api/messages/:conversationUserId
- Protected route
- Logic:
  1. Query Messages WHERE (sender_id = req.user.userId AND recipient_id = :conversationUserId)
                      OR (sender_id = :conversationUserId AND recipient_id = req.user.userId)
     ORDER BY created_at ASC
  2. Mark all messages as read where recipient_id = req.user.userId
  3. Return 200 { messages: [...] }

POST /api/messages
- Protected route
- Input: { recipientId, content, apartmentId (optional) }
- Logic:
  1. Validate content (max 2000 chars)
  2. Insert into Messages
  3. Create notification for recipient
  4. Return 201 { message: 'Sent' }

Error handling:
- 400 if content empty or too long
- 404 if recipient not found
```

**Acceptance Criteria:**
- [ ] User can view all conversations sorted by latest message
- [ ] User can view messages in a conversation
- [ ] User can send message to another user
- [ ] Messages linked to apartment if specified
- [ ] Recipient receives notification of new message

---

#### 3.4 Reviews System

**Copilot Prompt:**
```
Implement reviews in `routes/reviews.js`:

POST /api/reviews
- Protected route
- Input: { apartmentId, rating (1-5), title, comment }
- Logic:
  1. Validate: rating between 1 and 5, title 5-100 chars, comment 10-1000 chars
  2. Check user hasn't already reviewed this apartment (409 if duplicate)
  3. Insert into Reviews with status = 'pending'
  4. Return 201 { message: 'Review submitted for moderation' }

GET /api/apartments/:id/reviews
- Public route
- Logic:
  1. Query Reviews WHERE apartment_id = :id AND status = 'approved'
     ORDER BY created_at DESC
  2. Join with Users to get reviewer username (not email)
  3. Return 200 { reviews: [{ rating, title, comment, reviewerUsername, createdAt }] }

PUT /api/reviews/:id
- Protected route (reviewer only)
- Input: { rating, title, comment }
- Logic:
  1. Check review belongs to user
  2. Update Reviews SET rating, title, comment, status = 'pending', updated_at = NOW()
  3. Return 200 { message: 'Review updated, awaiting re-approval' }

DELETE /api/reviews/:id
- Protected route (reviewer only)
- Logic:
  1. Check review belongs to user
  2. DELETE FROM Reviews WHERE id = :id
  3. Return 200 { message: 'Review deleted' }

Admin endpoint: POST /api/admin/reviews/:id/moderate
- Protected route (admin only)
- Input: { status: 'approved' | 'rejected' }
- Logic:
  1. Update Reviews SET status = :status
  2. Create notification for reviewer
  3. Return 200 { message: 'Review moderated' }
```

**Acceptance Criteria:**
- [ ] User can submit review (pending moderation)
- [ ] Only approved reviews visible on apartment page
- [ ] User can edit/delete own review
- [ ] Duplicate review returns 409
- [ ] Admin can approve/reject reviews

---

#### 3.5 User Profile Page

**Copilot Prompt:**
```
Create src/routes/profile/+page.svelte:

Protected route (redirect to /login if not authenticated).

Display:
- Avatar (upload with file input, POST /api/profile/avatar)
- Email (display only, not editable)
- Username (editable)
- Phone (editable)
- Role (display only)
- Change password button (opens modal with old password + new password fields)

API endpoints needed:
GET /api/profile (returns user details)
PUT /api/profile (updates username, phone)
POST /api/profile/avatar (uploads avatar image, saves URL)
POST /api/profile/change-password (validates old password, updates to new)

Use Tailwind forms, blue theme, responsive.
```

**Acceptance Criteria:**
- [ ] User can view profile details
- [ ] User can update username and phone
- [ ] User can upload avatar (max 5MB, jpg/png)
- [ ] User can change password (requires old password)
- [ ] Avatar stored on server and URL saved to database

---

### **Phase 4: Landlord Admin Dashboard** (Week 7-8)

<task>
Build landlord-facing features: listing management, tenant slot view, payment tracking, income graphs, rent reminders. This is essential for landlords to manage their properties efficiently and for the platform to scale beyond manual admin work.
</task>

#### 4.1 Landlord Dashboard Homepage

**Copilot Prompt:**
```
Create src/routes/landlord/dashboard/+page.svelte:

Protected route (requireRole('landlord') on backend).

Display:
- Summary cards:
  - Total apartments listed
  - Total viewing requests (all statuses)
  - Total income this month (sum of completed payments)
  - Occupancy rate (rented rooms / total rooms)
- Recent viewing requests table (last 10, with status badges)
- Quick actions: "List New Apartment", "View All Listings"

Data fetched from:
- GET /api/landlord/stats (returns summary numbers)
- GET /api/landlord/viewing-requests?limit=10 (returns recent requests)

Use Chart.js for income graph (line chart, last 6 months).
```

**Acceptance Criteria:**
- [ ] Dashboard shows accurate summary stats
- [ ] Viewing requests table displays status with color-coded badges
- [ ] Income graph shows last 6 months of revenue
- [ ] Links to listing management and new listing form

---

#### 4.2 Listing Management

**Copilot Prompt:**
```
Create src/routes/landlord/listings/+page.svelte:

Protected route.

Display table of all apartments owned by landlord:
- Columns: Title, City, Rent, Status, Actions
- Status badge: available (green), rented (blue), unavailable (gray)
- Actions: Edit, Delete, Mark Unavailable/Available

API endpoints:
GET /api/landlord/apartments (returns all apartments where owner_id = req.user.userId)
PUT /api/apartments/:id (updates apartment, landlord can only edit own)
DELETE /api/apartments/:id (soft delete: set is_active = 0)
POST /api/apartments/:id/toggle-status (toggles between available/unavailable)

Use Tailwind table, responsive, search/filter by city.
```

**Acceptance Criteria:**
- [ ] Landlord sees only their own apartments
- [ ] Landlord can edit apartment details
- [ ] Landlord can mark apartment as unavailable (hides from search)
- [ ] Delete confirmation modal before soft delete

---

#### 4.3 Tenant Slot Management (Multi-Room)

**Copilot Prompt:**
```
Create landlord feature: tenant slot view for apartments with multiple rooms.

Add to Apartments table (if not exists):
- total_rooms INT (number of rentable rooms in apartment)

Create TenantSlots table:
- id UNIQUEIDENTIFIER PRIMARY KEY
- apartment_id UNIQUEIDENTIFIER FOREIGN KEY REFERENCES Apartments(id)
- room_number INT
- tenant_id UNIQUEIDENTIFIER NULLABLE FOREIGN KEY REFERENCES Users(id)
- rent_amount_eur DECIMAL(10, 2)
- move_in_date DATE
- move_out_date DATE
- payment_status NVARCHAR(20) CHECK (payment_status IN ('paid', 'pending', 'overdue'))

Create src/routes/landlord/apartments/[id]/tenants/+page.svelte:
- Display room slots in grid
- Each slot shows: room number, tenant name (or "Vacant"), rent amount, payment status
- Actions: Assign tenant, Update rent, Mark payment received

API endpoints:
GET /api/landlord/apartments/:id/slots (returns slots for apartment)
POST /api/landlord/apartments/:id/slots (creates new slot)
PUT /api/landlord/slots/:id (updates slot, e.g., assigns tenant)
POST /api/landlord/slots/:id/mark-paid (updates payment_status to 'paid')
```

**Acceptance Criteria:**
- [ ] Landlord can view all room slots for an apartment
- [ ] Landlord can assign tenant to a slot
- [ ] Landlord can update rent amount per slot
- [ ] Payment status color-coded: green (paid), yellow (pending), red (overdue)

---

#### 4.4 Income Tracking & Graphs

**Copilot Prompt:**
```
Create src/routes/landlord/income/+page.svelte:

Display:
- Total income (all time)
- Monthly income graph (last 12 months, bar chart with Chart.js)
- Income breakdown by apartment (pie chart)
- Payment history table (tenant, apartment, amount, date, status)

Data fetched from:
GET /api/landlord/income/summary (returns total, monthly breakdown, by-apartment breakdown)
GET /api/landlord/income/history (returns all payment records for landlord's apartments)

Logic on backend:
- Query TenantSlots WHERE apartment_id IN (landlord's apartments) AND payment_status = 'paid'
- Group by month for graph
- Group by apartment for pie chart
```

**Acceptance Criteria:**
- [ ] Graph shows accurate monthly income for last 12 months
- [ ] Pie chart shows income distribution by apartment
- [ ] Payment history table paginated (50 per page)
- [ ] Export to CSV button (downloads payment history)

---

#### 4.5 Automated Rent Reminders

**Copilot Prompt:**
```
Implement automated rent reminder system:

1. Add cron job (use node-cron package) in backend:
   - Runs daily at 9 AM
   - Query TenantSlots WHERE payment_status = 'pending' AND move_in_date < TODAY
   - For each overdue slot:
     - Send email to tenant: "Rent reminder for [apartment]. Due: [date]. Amount: [rent]."
     - Log email to EmailLogs

2. Manual reminder endpoint:
POST /api/landlord/slots/:id/send-reminder
- Protected route (landlord only)
- Logic:
  1. Check slot belongs to landlord's apartment
  2. Send reminder email immediately
  3. Return 200 { message: 'Reminder sent' }

3. Update payment_status to 'overdue' if move_in_date + 7 days < TODAY and still pending.
```

**Acceptance Criteria:**
- [ ] Cron job runs daily and sends reminders
- [ ] Manual reminder button works from tenant slot view
- [ ] Payment status auto-updates to 'overdue' after 7 days
- [ ] All reminders logged to EmailLogs

---

### **Phase 5: Advanced Features & Scale** (Week 9-12)

<task>
Implement tenant matching algorithm for shared apartments, digital contract generation with e-signatures, escrow payment model (Vinted-style), platform fee deduction (2%), and multi-language support. These features differentiate SichrPlace and prepare for scale.
</task>

#### 5.1 Tenant Matching Algorithm

**Copilot Prompt:**
```
Implement tenant matching for shared apartments:

Add to Users table:
- age INT
- lifestyle_tags NVARCHAR(500) (comma-separated: quiet, social, student, professional, early_bird, night_owl)
- smoking BIT
- has_pets BIT

Create TenantApplications table:
- id UNIQUEIDENTIFIER PRIMARY KEY
- apartment_id UNIQUEIDENTIFIER FOREIGN KEY REFERENCES Apartments(id)
- applicant_id UNIQUEIDENTIFIER FOREIGN KEY REFERENCES Users(id)
- status NVARCHAR(20) CHECK (status IN ('pending', 'approved', 'rejected'))
- compatibility_score FLOAT (0.0 to 1.0)
- created_at DATETIME2(7)

Matching algorithm (backend service):
1. For apartment with N vacant slots, fetch all applicants with status = 'pending'
2. Score compatibility based on:
   - Age difference: closer age = higher score (use exponential decay)
   - Lifestyle overlap: count matching tags, normalize to 0-1
   - Smoking/pets: mismatch = -0.2 penalty
   - Schedule: early_bird + night_owl = -0.1 penalty
3. Generate all possible combinations of N applicants
4. Score each combination (sum of pairwise compatibility scores)
5. Return top 5 combinations ranked by total score

API endpoint:
POST /api/landlord/apartments/:id/match-tenants
- Protected route (landlord only)
- Logic:
  1. Run matching algorithm
  2. Return 200 { suggestions: [{ applicants: [...], score: 0.85 }, ...] }

Landlord can approve a suggestion, which assigns all applicants to slots.
```

**Acceptance Criteria:**
- [ ] Matching algorithm considers age, lifestyle, smoking, pets, schedule
- [ ] Returns top 5 ranked combinations
- [ ] Landlord can approve a combination, auto-assigning tenants to slots
- [ ] Compatibility score visible to landlord

---

#### 5.2 Digital Contract Generation

**Copilot Prompt:**
```
Implement digital contract generation:

Add Contracts table:
- id UNIQUEIDENTIFIER PRIMARY KEY
- apartment_id UNIQUEIDENTIFIER FOREIGN KEY REFERENCES Apartments(id)
- tenant_id UNIQUEIDENTIFIER FOREIGN KEY REFERENCES Users(id)
- landlord_id UNIQUEIDENTIFIER FOREIGN KEY REFERENCES Users(id)
- contract_text NVARCHAR(MAX) (HTML formatted)
- status NVARCHAR(20) CHECK (status IN ('draft', 'sent', 'signed_tenant', 'signed_both'))
- tenant_signature_url NVARCHAR(500)
- landlord_signature_url NVARCHAR(500)
- created_at DATETIME2(7)
- signed_at DATETIME2(7)

Contract generation logic:
1. Use template (load from file or database):
   - Landlord name, address
   - Tenant name, address
   - Apartment address
   - Rent amount, deposit, utilities
   - Move-in/out dates
   - Special clauses (pets, subletting, etc.)
2. Fill template with data from Apartments and Users tables
3. Save as HTML in contract_text field

API endpoints:
POST /api/contracts/generate
- Input: { apartmentId, tenantId }
- Protected route (landlord only)
- Logic:
  1. Generate contract from template
  2. Insert into Contracts with status = 'draft'
  3. Return 200 { contractId, contractHTML }

POST /api/contracts/:id/send
- Protected route (landlord only)
- Logic:
  1. Update status = 'sent'
  2. Send email to tenant with contract preview and sign link
  3. Return 200 { message: 'Contract sent to tenant' }

GET /api/contracts/:id
- Protected route (tenant or landlord only)
- Returns contract details

POST /api/contracts/:id/sign
- Protected route (tenant or landlord)
- Input: { signatureDataUrl } (base64 PNG from canvas)
- Logic:
  1. Save signature image to filesystem
  2. Update tenant_signature_url or landlord_signature_url
  3. Update status: if tenant signs, status = 'signed_tenant'; if both signed, status = 'signed_both'
  4. Notify other party via email
  5. Return 200 { message: 'Contract signed' }
```

**Acceptance Criteria:**
- [ ] Contract generated from template with real data
- [ ] Tenant receives contract via email
- [ ] Tenant can sign electronically (canvas signature)
- [ ] Landlord signs after tenant
- [ ] Both signatures saved as images
- [ ] Contract status tracks signing progress

---

#### 5.3 Escrow Payment Model

**Copilot Prompt:**
```
Implement Vinted-style escrow for viewing payments:

Modify Payments table:
- Add escrow_status NVARCHAR(20) CHECK (escrow_status IN ('held', 'released', 'refunded'))
- Add platform_fee_eur DECIMAL(10, 2) (2% of amount)
- Add release_date DATETIME2(7)

Payment flow changes:
1. Tenant pays €25 → held in "platform account" (escrow_status = 'held')
2. Viewing completed → POST /api/viewing-ready triggers:
   - Calculate platform_fee = 25 * 0.02 = €0.50
   - Update escrow_status = 'released'
   - Transfer €24.50 to landlord (via PayPal Payouts API or manual)
   - Retain €0.50 as platform fee
   - Set release_date = NOW()

Refund flow:
POST /api/viewing-requests/:id/refund
- Protected route (admin or requester if within 24h of submission)
- Logic:
  1. Check payment status = 'completed' and escrow_status = 'held'
  2. Call PayPal refund API
  3. Update escrow_status = 'refunded', payment status = 'refunded'
  4. Update viewing request status = 'cancelled'
  5. Send refund confirmation email

Landlord payout endpoint:
POST /api/payouts/:paymentId
- Protected route (admin only)
- Logic:
  1. Check escrow_status = 'released' and not yet paid out
  2. Call PayPal Payouts API to send €24.50 to landlord's PayPal
  3. Log payout in PayoutLogs table
  4. Return 200 { message: 'Payout successful' }
```

**Acceptance Criteria:**
- [ ] Viewing payment held in escrow until completed
- [ ] Platform fee (2%) calculated and retained
- [ ] Remainder transferred to landlord after viewing
- [ ] Refunds processed correctly
- [ ] Admin dashboard shows escrow balances and pending payouts

---

#### 5.4 Multi-Language Support (i18n)

**Copilot Prompt:**
```
Add multi-language support to frontend:

1. Install svelte-i18n package
2. Create translations files in src/lib/translations/:
   - en.json (English)
   - de.json (German)
3. Structure:
   {
     "common": {
       "search": "Search",
       "login": "Login",
       "logout": "Logout"
     },
     "apartment": {
       "title": "Apartment Details",
       "rent": "Monthly Rent",
       "request_viewing": "Request Viewing"
     },
     ...
   }

4. Wrap app in I18n provider in +layout.svelte:
   import { init, locale } from 'svelte-i18n';
   init({ fallbackLocale: 'en', initialLocale: 'de' });

5. Use $t function in components:
   <h1>{$t('apartment.title')}</h1>

6. Language switcher in navbar:
   <select bind:value={$locale}>
     <option value="en">English</option>
     <option value="de">Deutsch</option>
   </select>

Persist language choice in localStorage.
```

**Acceptance Criteria:**
- [ ] UI displays in English and German
- [ ] Language switcher in navbar
- [ ] Language choice persists across sessions
- [ ] All user-facing strings translated (at least common ones)

---

## 🧪 Testing Strategy

<task>
Implement unit tests for validators and services, integration tests for API endpoints, and E2E tests for critical user flows (register, login, search, request viewing, payment). Use Vitest for unit/integration, Playwright for E2E.
</task>

<format>
Create test files in `backend/tests/` for unit tests, `backend/tests/integration/` for API tests, and `e2e/` for Playwright tests. Each test file should cover one module or endpoint. Use descriptive test names (e.g., "should return 409 when email already exists").
</format>

### Unit Tests (Vitest)

**Copilot Prompt:**
```
Create backend/tests/validators.test.js:

Test parseNumberSafe:
- Returns null for undefined
- Returns null for NaN
- Returns null for negative when min=0
- Returns null for values > max
- Returns parsed number for valid input

Test parseDateSafe:
- Returns null for undefined
- Returns null for invalid date string
- Returns null for dates before 1900
- Returns null for dates after 2100
- Returns Date object for valid ISO date

Test addDays:
- Correctly adds days within same month
- Correctly crosses month boundary
- Correctly crosses year boundary
- Handles negative days (subtract)

Use Vitest: import { describe, it, expect } from 'vitest';
```

### Integration Tests (Vitest + Supertest)

**Copilot Prompt:**
```
Create backend/tests/integration/auth.test.js:

Test POST /api/auth/register:
- Returns 201 for valid input
- Returns 409 for duplicate email
- Returns 400 for weak password
- Returns 400 for missing required field

Test POST /api/auth/login:
- Returns 200 and JWT for valid credentials
- Returns 401 for wrong password
- Returns 403 for unverified email

Test GET /api/auth/verify:
- Returns 200 for valid token
- Returns 401 for expired token
- Updates email_verified to 1

Use Supertest to make HTTP requests:
import request from 'supertest';
import app from '../../index.js';

describe('Auth endpoints', () => {
  it('should register a new user', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send({ email: 'test@example.com', username: 'testuser', password: 'Password123', role: 'tenant' });
    expect(res.status).toBe(201);
  });
});
```

### E2E Tests (Playwright)

**Copilot Prompt:**
```
Create e2e/viewing-request.spec.js:

Test complete viewing request flow:
1. User registers
2. User verifies email (mock verification link)
3. User logs in
4. User searches for apartments
5. User clicks on apartment
6. User clicks "Request Viewing"
7. User fills form and submits
8. User redirected to payment
9. User completes PayPal payment (mock PayPal sandbox)
10. User sees confirmation message

Use Playwright:
import { test, expect } from '@playwright/test';

test('complete viewing request flow', async ({ page }) => {
  // Navigate to register page
  await page.goto('https://yoursite.com/register');
  // Fill form
  await page.fill('input[name="email"]', 'test@example.com');
  await page.fill('input[name="username"]', 'testuser');
  await page.fill('input[name="password"]', 'Password123');
  await page.click('button[type="submit"]');
  // Assert success message
  await expect(page.locator('text=Check email to verify')).toBeVisible();
  
  // Continue with login, search, viewing request, payment...
});
```

---

## 📝 Context/Task/Format Templates for Copilot

<context>
Each feature below follows the same pattern: context about why the feature exists and how it fits into the larger system, a specific task describing what to build, and a format specifying how to structure the code or output.
</context>

<task>
Use these templates when prompting GitHub Copilot or Claude Haiku 4.5 in VS Code. Copy the relevant template, fill in the specifics, and paste into the AI assistant chat. This ensures consistent, high-quality code generation aligned with the project's architecture and standards.
</task>

<format>
Each template has three sections:
1. **Context:** Background information the AI needs to understand the feature.
2. **Task:** Specific, actionable instruction (e.g., "Create endpoint X with inputs Y and logic Z").
3. **Format:** How to structure the code (file names, function signatures, error handling patterns).
</format>

---

### Example Template: New API Endpoint

```
<context>
SichrPlace is a remote apartment viewing platform. We use Express.js for the backend, MSSQL for the database, and JWT for authentication. All endpoints must include proper validation, error handling, and logging. Protected routes use the authenticateToken middleware.
</context>

<task>
Create a new endpoint POST /api/[resource] that:
- Accepts JSON input with fields [field1, field2, ...]
- Validates input using [validation library or manual checks]
- Inserts/updates data in [TableName]
- Returns 201 on success with [response shape]
- Returns 400/404/409/500 with clear error messages
</task>

<format>
File: backend/routes/[resource].js

Structure:
- Import required modules (express, mssql, middleware)
- Define router
- Implement endpoint with async/await
- Use try/catch for error handling
- Log errors with context (req.method, req.url, req.body)
- Export router

Error responses:
{ error: "Human-readable message", details: "Optional technical details" }
</format>
```

---

## 🚀 Deployment Checklist

### Frontend (GitHub Pages)

- [ ] Configure SvelteKit adapter-static
- [ ] Set base path to match GitHub repo name
- [ ] Create GitHub Actions workflow for auto-deploy on push to main
- [ ] Enable GitHub Pages in repo settings (source: gh-pages branch)
- [ ] Test all routes work with client-side routing

### Backend (Self-Hosted VPS)

- [ ] Provision VPS (Hetzner, DigitalOcean, etc.)
- [ ] Install Node.js 20.x LTS
- [ ] Install MSSQL Server 2022
- [ ] Configure firewall (allow 443, 3000, 1433 only from trusted IPs)
- [ ] Clone backend repo
- [ ] Set environment variables in .env file
- [ ] Run database migrations
- [ ] Start backend with PM2 (process manager)
- [ ] Set up reverse proxy (Nginx) for HTTPS
- [ ] Obtain SSL certificate (Let's Encrypt)
- [ ] Configure domain DNS to point to VPS IP

### Environment Variables

**Backend (.env)**
```
NODE_ENV=production
PORT=3000
DATABASE_SERVER=localhost
DATABASE_NAME=sichrplace
DATABASE_USER=sa
DATABASE_PASSWORD=YourStrongPassword
JWT_SECRET=YourRandomSecret
GMAIL_USER=your-email@gmail.com
GMAIL_APP_PASSWORD=YourAppPassword
PAYPAL_CLIENT_ID=YourPayPalClientID
PAYPAL_CLIENT_SECRET=YourPayPalClientSecret
PAYPAL_MODE=live
GOOGLE_MAPS_API_KEY=YourGoogleMapsKey
FRONTEND_URL=https://username.github.io/sichrplace
```

**Frontend (.env)**
```
VITE_API_BASE_URL=https://api.sichrplace.com
VITE_GOOGLE_MAPS_API_KEY=YourGoogleMapsKey
```

---

## 📚 Reference Links

- **SvelteKit Docs:** https://kit.svelte.dev/docs
- **Tailwind CSS:** https://tailwindcss.com/docs
- **MSSQL Node Package:** https://www.npmjs.com/package/mssql
- **PayPal REST API:** https://developer.paypal.com/docs/api/overview/
- **Nodemailer:** https://nodemailer.com/about/
- **Google Maps JavaScript API:** https://developers.google.com/maps/documentation/javascript
- **Playwright:** https://playwright.dev/docs/intro
- **Vitest:** https://vitest.dev/guide/

---

**End of Roadmap**

*This roadmap is designed to be fed directly into GitHub Copilot or Claude Haiku 4.5 via VS Code extensions. Each phase builds incrementally on the previous, with clear acceptance criteria and context-aware prompts. Adapt timelines based on team size and complexity.*