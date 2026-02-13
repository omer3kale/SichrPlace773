# SichrPlace-v2: Copilot Context Engineering Prompts

**Purpose**: Self-contained, structured prompts for Copilot (or other AI tools) to generate SvelteKit frontend code that strictly adheres to your frozen backend/SQL contracts.

**How to Use**:
1. Open a terminal or Copilot chat
2. Copy the entire `<context>...<task>` block for the feature you want to build
3. Paste into Copilot (or similar AI tool)
4. Run and collect the generated code
5. Paste generated files directly into your project structure

---

## 0. Global Frontend Context (Start Here)

**Use this for all frontend work.** Paste once at the start of any Copilot conversation about frontend.

```text
<context>
Project: SichrPlace v2

Tech stack:
- Frontend: SvelteKit (src/routes, +page.svelte files, src/lib/components)
- Backend: Express.js with 8 route modules
- Database: MSSQL with 7 core tables
- Auth: JWT via /api/auth endpoints

Backend/SQL contracts are FROZEN and must not be changed. Use them as source of truth.

Key reference docs in this workspace:
- ARCHITECTURE-COMPLETE-GUIDE.md  (full frontend → API → SQL mapping)
- FRONTEND-API-SQL-MAPPING.md      (page-level endpoint + table field mappings)
- WORKSPACE-DIAGRAMS-GUIDE.md      (Svelte routes, backend routes, DB tables)
- SCHEMA-FOUNDATION-SUMMARY.md     (schema-as-contract pattern overview)

Frontend goal:
- Rebuild the existing SichrPlace HTML site as a SvelteKit app that strictly follows the mappings in:
  - FRONTEND-API-SQL-MAPPING.md
  - ARCHITECTURE-COMPLETE-GUIDE.md

Rules:
- Do NOT change API endpoints, HTTP methods, or request/response shapes.
- Do NOT change SQL field names or table structures.
- For every page, read its row(s) in FRONTEND-API-SQL-MAPPING.md and use that as the contract.
- Use fetch('/api/...') from Svelte pages; assume backend is on the same origin under /api.
- Use JWT token stored in localStorage as `token` for authenticated routes: `Authorization: Bearer <token>`.

Target Svelte routes (from WORKSPACE-DIAGRAMS-GUIDE.md):
- src/routes/+page.svelte                      → landing / search entry
- src/routes/auth/login/+page.svelte          → login
- src/routes/auth/register/+page.svelte       → register
- src/routes/apartments/+page.svelte          → listing/search results
- src/routes/apartments/[id]/+page.svelte     → apartment detail
- src/routes/applicant/+page.svelte           → applicant profile/dashboard
- src/routes/booking/+page.svelte             → viewing requests dashboard
- src/routes/search/+page.svelte              → advanced search page
- src/routes/favorites/+page.svelte           → favorites listing
- src/routes/messages/+page.svelte            → conversations and threads
- src/routes/notifications/+page.svelte       → notification center

Shared components:
- src/lib/components/ApartmentCard.svelte
- src/lib/components/SearchForm.svelte
- src/lib/components/NotificationBell.svelte
- src/lib/components/Layout/Header.svelte
- src/lib/components/Layout/Footer.svelte

Use the design language implied by the existing HTML site:
- Clean, apartment marketplace style.
- Cards for listings.
- Clear call-to-action buttons.
- Simple responsive layout (CSS or Tailwind; NO design system changes).

Always cross-check each page against the mapping tables in FRONTEND-API-SQL-MAPPING.md so data fields match the documented DTOs.
</context>
```

---

## 1. Landing + Search Results Pages

**Objective**: Build the landing page and the apartment listing page in SvelteKit, exactly matching the behavior and data contracts.

**Coverage**:
- Landing hero with search form
- Apartment listing with filters
- Search form component
- Apartment card component

**Generated Files**: 4 components
- `src/routes/+page.svelte`
- `src/lib/components/SearchForm.svelte`
- `src/routes/apartments/+page.svelte`
- `src/lib/components/ApartmentCard.svelte`

### Prompt to Copy:

```text
<context>
Objective: Build the landing page and the apartment listing page in SvelteKit, exactly matching the behavior and data contracts documented in:

- FRONTEND-API-SQL-MAPPING.md
  - "Apartment Management - Apartment Listing Page"
  - "Advanced Search Page"
- ARCHITECTURE-COMPLETE-GUIDE.md
  - "Frontend Pages by Category → Apartment Discovery"
  - "API Endpoint Reference → /api/apartments, /api/advanced-search"
- WORKSPACE-DIAGRAMS-GUIDE.md
  - Page URLs: landing, apartments list, search
  - Database schema for Apartments

Back-end constraints:
- Search endpoint: GET /api/apartments
- Advanced search endpoint: GET /api/advanced-search
- Query params: city, minPrice, maxPrice, minRooms, maxRooms, furnished, petFriendly, limit, offset
- Response: JSON as per FRONTEND-API-SQL-MAPPING.md "Apartment Listing Page" (id, title, description, address, city, price, rooms, furnished, petfriendly, images, createdAt, count)

Frontend requirements:

1) src/routes/+page.svelte (Landing)
- Hero section with SichrPlace branding.
- Embedded SearchForm with fields:
  - city (text input)
  - minPrice, maxPrice (number inputs)
  - minRooms (number)
  - furnished (checkbox)
  - petFriendly (checkbox)
- On submit, navigate to /apartments with the selected filters as query params.
- No direct data fetching here; it only builds the URL.

2) src/lib/components/SearchForm.svelte
- Reusable form component.
- Accepts initial values from props (for e.g. pre-filled on /apartments).
- Emits a custom event `submit` with the filter payload on form submit.
- Fields and names must match query params expected by /api/apartments (city, minPrice, maxPrice, minRooms, furnished, petFriendly).

3) src/routes/apartments/+page.svelte (Listing)
- Reads query params from SvelteKit's `$page.url.searchParams`.
- Calls GET /api/apartments with those query params.
- Renders results using a grid of ApartmentCard components.
- Handles three states: loading, empty results, results found.
- Pagination support: limit/offset query params and simple next/prev buttons.
- Data fields used in UI:
  - title, address, city, price, rooms, furnished, petfriendly, images.

4) src/lib/components/ApartmentCard.svelte
- Props: an apartment object with fields documented in FRONTEND-API-SQL-MAPPING "Apartment Listing Page".
- UI:
  - Thumbnail image (fallback if no images).
  - Title.
  - Address + city.
  - Price per month.
  - Rooms.
  - Furnished/pet-friendly badges.
  - Clickable card linking to /apartments/[id].

Use only the fields and endpoints as documented. Do not invent new fields or change API paths.
</context>

<task>
Generate:
- src/routes/+page.svelte
- src/lib/components/SearchForm.svelte
- src/routes/apartments/+page.svelte
- src/lib/components/ApartmentCard.svelte

All code should be valid SvelteKit, ready to paste into the project. Use fetch('/api/...') and $page from '@sveltejs/kit'.
</task>
```

---

## 2. Apartment Detail + Favorites + Viewing Request Integration

**Objective**: Implement the apartment detail page, including favorite toggle and viewing request entry.

**Coverage**:
- Apartment detail view with amenities
- Favorite toggle button
- Viewing request form integration
- Landlord contact info

**Generated Files**: 2 pages
- `src/routes/apartments/[id]/+page.svelte`
- `src/routes/booking/+page.svelte`

### Prompt to Copy:

```text
<context>
Objective: Implement the apartment detail page, including favorite toggle and viewing request entry, matching the contracts in:

- FRONTEND-API-SQL-MAPPING.md
  - "Apartment Management - Apartment Detail/Offer Page"
  - "Viewing Requests - Viewing Request Creation"
  - "Favorites Management"
- ARCHITECTURE-COMPLETE-GUIDE.md
  - Frontend: offer.html, viewing-request.html
  - API: /api/apartments (GET :id), /api/viewing-requests, /api/favorites
  - DB: Apartments, ViewingRequests, Favorites, Landlords
- WORKSPACE-DIAGRAMS-GUIDE.md
  - Svelte pages: apartment/[id], booking

Backend contracts to respect:
- GET /api/apartments/:id
  - Returns apartment fields + landlord info as documented.
- POST /api/favorites
  - Body: { apartmentId }
  - 201 on success, 409 on duplicate.
- DELETE /api/favorites/:apartmentId
- POST /api/viewing-requests
  - Body: { apartmentId, viewingDate (ISO), notes }
  - Returns new viewing request with status = 'pending'.

Frontend requirements:

1) src/routes/apartments/[id]/+page.svelte
- On mount, fetch GET /api/apartments/:id.
- Show:
  - Title, address, city, price, rooms, size.
  - Description.
  - Amenity chips based on the documented fields (HasWashingMachine, HasDryer, HasDishwasher, etc.).
  - Landlord summary (companyName/contactName, email, phone, city).
- Favorite button:
  - Uses /api/favorites and /api/favorites/:apartmentId with JWT token.
  - Visual toggle state (Saved / Save).
- Viewing request button:
  - Navigates to /booking?apartmentId=<id> (see separate booking page).

2) src/routes/booking/+page.svelte
- Reads apartmentId from query param.
- Fetches apartment summary from /api/apartments/:id (title, address, price).
- Form with:
  - viewingDate (datetime-local)
  - notes (textarea)
- On submit:
  - Calls POST /api/viewing-requests with correct JSON body.
  - On success, redirect to a viewing requests dashboard or show success message.

3) Favorite logic
- Implement a small helper in the detail page to:
  - Check if current apartment is in the user's favorites:
    - Option 1: call GET /api/favorites and check by apartmentId.
    - Option 2: optimistically toggle and trust server 409 for duplicates.
- Show error messages on failure (409 or network).

Use field names exactly as in the docs (apartmentId, viewingDate, etc.).
</context>

<task>
Generate:
- src/routes/apartments/[id]/+page.svelte
- src/routes/booking/+page.svelte

Make them self-contained and ready to paste.
</task>
```

---

## 3. Authentication (Login + Register)

**Objective**: Implement login and registration flows with JWT token management.

**Coverage**:
- Login form with validation
- Registration form with field validation
- JWT token storage and auth header management
- Redirect on successful auth

**Generated Files**: 2 pages
- `src/routes/auth/login/+page.svelte`
- `src/routes/auth/register/+page.svelte`

### Prompt to Copy:

```text
<context>
Objective: Build authentication pages (login and register) matching backend contracts in:

- FRONTEND-API-SQL-MAPPING.md
  - "Authentication Flow - Login Page"
  - "Authentication Flow - Registration Page"
- ARCHITECTURE-COMPLETE-GUIDE.md
  - "API Endpoint Reference → /api/auth"
  - "Database Tables Reference → Users Table"

Backend contracts (from /api/auth):
- POST /api/auth/login
  - Body: { email, password }
  - Response: { success: true, token: "jwt_token", user: { id, email, firstName, lastName, role } }
- POST /api/auth/register
  - Body: { firstName, lastName, email, password, phone (optional), role: 'applicant'|'landlord' }
  - Response: { success: true, userId, token }

Frontend requirements:

1) src/routes/auth/login/+page.svelte
- Form fields:
  - email (email input, required)
  - password (password input, required)
- On submit:
  - Send POST /api/auth/login
  - On success:
    - Store token in localStorage as 'token'
    - Redirect to /applicant (or /apartment if role = 'landlord') after checking response.user.role
  - On error:
    - Display error message (invalid credentials, etc.)

2) src/routes/auth/register/+page.svelte
- Form fields:
  - firstName (text, required, min 2 chars)
  - lastName (text, required, min 2 chars)
  - email (email, required, must be unique - server will reject dupes)
  - phone (tel, optional)
  - password (password, required, min 8 chars)
  - confirmPassword (password, must match password)
  - role (radio or select: 'applicant' or 'landlord', required)
  - terms (checkbox, required)
- Validation:
  - Client-side: lengths, email format, password match, required fields.
  - Server-side errors: display on form.
- On submit:
  - Send POST /api/auth/register
  - On success:
    - Show confirmation message and link to login, or auto-login and redirect.
  - On error:
    - Display error (email already exists, validation failed, etc.).

3) Auth token management:
- After login/register success, store token in localStorage.
- For all future authenticated requests (e.g., GET /api/applicant/profile):
  - Include header: Authorization: Bearer <token>
- Implement a small auth utility in src/lib/auth.ts or similar to manage token get/set/clear.

Use field names exactly as documented in the backend contract.
</context>

<task>
Generate:
- src/routes/auth/login/+page.svelte
- src/routes/auth/register/+page.svelte
- src/lib/auth.ts (utility for token management)

All code should be production-ready SvelteKit, with proper error handling and validation.
</task>
```

---

## 4. Profile + Matching Recommendations

**Objective**: Build the applicant profile page and a simple recommendations page.

**Coverage**:
- User profile form (employment, income, preferences)
- Profile update submission
- Matching recommendations list
- Match score display

**Generated Files**: 2 pages
- `src/routes/applicant/+page.svelte`
- `src/routes/recommendations/+page.svelte`

### Prompt to Copy:

```text
<context>
Objective: Build the applicant profile page and a simple recommendations page that consume:

- ApplicantProfiles table and endpoints from FRONTEND-API-SQL-MAPPING:
  - /api/applicant (GET/PUT profile)
  - /api/compare/match (GET matches or POST match)
- Mapping from ARCHITECTURE-COMPLETE-GUIDE:
  - Frontend: applicant-dashboard.html, recommendations.
  - DB: Users, ApplicantProfiles, Apartments.

Backend contracts:
- GET /api/applicant/profile
  - Returns applicant profile DTO: firstName, lastName, email, phone, city, employmentStatus, monthlyIncome, desiredPriceRange, desiredRooms, moveInDate, occupation, preferences JSON.
  - Requires: Authorization Bearer <token>
- PUT /api/applicant/profile
  - Body: Same profile fields for update.
  - Requires: Authorization Bearer <token>
- GET /api/compare/match
  - Query params: maxPrice, desiredRooms, preferredCities (optional), limit, offset
  - Returns array of { apartmentId, title, score, matchReasons } or { apartment, matchScore } depending on your DTO.

Frontend requirements:

1) src/routes/applicant/+page.svelte (Profile)
- On mount, fetch GET /api/applicant/profile with JWT.
- Display sections:
  - Personal (firstName, lastName, email, phone, city).
  - Employment (employmentStatus, monthlyIncome, occupation).
  - Preferences (desiredPriceRange, desiredRooms, moveInDate, preferences JSON field).
- Bind form fields to profile object.
- On submit, send PUT /api/applicant/profile.
- Validate length/required fields according to the documented constraints.
- Show success/error messages.
- Also include a button to navigate to /recommendations.

2) src/routes/recommendations/+page.svelte
- On mount, call GET /api/compare/match (use current profile's criteria if available).
- Render a list:
  - Title, city, price.
  - Match score as a percentage or bar.
  - Short list of matchReasons if available (budget match, room match, city match).
- Each item links to /apartments/[id].
- Handle loading and empty states.

Use the exact field names from FRONTEND-API-SQL-MAPPING for both requests and responses.
</context>

<task>
Generate:
- src/routes/applicant/+page.svelte
- src/routes/recommendations/+page.svelte

Make them self-contained and ready to paste into the project. Include proper error handling and JWT token usage.
</task>
```

---

## 5. Messages + Notifications

**Objective**: Implement minimal but functional Messages and Notifications UIs.

**Coverage**:
- Message conversations list
- Message thread view
- Send message form
- Notification bell component
- Notification dropdown with mark-as-read

**Generated Files**: 2 components
- `src/routes/messages/+page.svelte`
- `src/lib/components/NotificationBell.svelte`

### Prompt to Copy:

```text
<context>
Objective: Implement minimal but functional Messages and Notifications UIs that align with:

- FRONTEND-API-SQL-MAPPING:
  - "Messaging & Communication - Chat/Messages Page"
  - "Favorites & Notifications - Notifications Management"
- ARCHITECTURE-COMPLETE-GUIDE:
  - /api/messages, /api/notifications sections
- DB: Messages, Notifications tables

Backend contracts:
- Messages:
  - GET /api/messages/conversations
    - Returns array of { conversationUserId, lastMessage, lastMessageDate, userName }
  - GET /api/messages/:conversationUserId
    - Query: limit, offset
    - Returns array of messages { id, senderId, recipientId, content, isRead, createdAt }
  - POST /api/messages
    - Body: { recipientId, content, apartmentId (optional) }
    - Returns: { id, senderId, recipientId, content, isRead, createdAt }
  - POST /api/messages/:id/read
    - Marks message as read
- Notifications:
  - GET /api/notifications?filter=all|unread&type=...&limit=&offset=
    - Returns: { id, type, title, message, isRead, createdAt, linkUrl }
  - POST /api/notifications/:id/read
  - POST /api/notifications/read-all

Frontend requirements:

1) src/routes/messages/+page.svelte
- Layout:
  - Left column (sidebar): list of conversations from /api/messages/conversations.
    - Click to select a conversation.
    - Show unread indicator if applicable.
  - Right column (main): messages thread for selected user from /api/messages/:conversationUserId.
- Message thread:
  - Display messages with sender name and timestamp.
  - Mark messages as read on view.
- Input box:
  - Placeholder: "Type message..."
  - Send button to POST /api/messages with { recipientId, content, optional apartmentId }.
  - On send, append to thread and clear input.
- Handle loading and empty states.

2) src/lib/components/NotificationBell.svelte
- Bell icon with unread count badge.
- On click, toggle dropdown list.
- Dropdown shows:
  - Recent notifications (GET /api/notifications?filter=unread).
  - Each item: type badge, title, message, createdAt.
- Actions inside dropdown:
  - "Mark as read" (POST /api/notifications/:id/read) on individual item.
  - "Mark all as read" button (POST /api/notifications/read-all).
  - Close dropdown after action.
- Optional: auto-refresh every 30s or manual refresh button.

Use field names (senderId, recipientId, content, isRead, createdAt, type, title, message, linkUrl) exactly as documented.
All authenticated requests must include Authorization Bearer <token> header.
</context>

<task>
Generate:
- src/routes/messages/+page.svelte
- src/lib/components/NotificationBell.svelte

Make them self-contained and production-ready. Include proper error handling, JWT token management, and loading states.
</task>
```

---

## 6. Favorites Listing Page

**Objective**: Display user's saved apartments in a dedicated favorites page.

**Coverage**:
- Favorite apartments grid
- Remove from favorites action
- Link to apartment detail

**Generated Files**: 1 page
- `src/routes/favorites/+page.svelte`

### Prompt to Copy:

```text
<context>
Objective: Build a favorites listing page that displays the user's saved apartments.

- FRONTEND-API-SQL-MAPPING:
  - "Favorites Management"
- ARCHITECTURE-COMPLETE-GUIDE:
  - /api/favorites endpoint
  - Favorites table schema
- WORKSPACE-DIAGRAMS-GUIDE.md:
  - Page URL: /favorites

Backend contract:
- GET /api/favorites
  - Query: limit, offset
  - Returns: array of { id, title, price, rooms, city, furnished, petfriendly, images, createdAt, apartmentId }
  - Requires: Authorization Bearer <token>
- DELETE /api/favorites/:apartmentId
  - Deletes favorite, returns success
  - Requires: Authorization Bearer <token>

Frontend requirements:

1) src/routes/favorites/+page.svelte
- On mount, fetch GET /api/favorites.
- Render as a grid of apartment cards (similar to listings, but with a "Remove from favorites" button).
- Each card:
  - Image, title, address, city, price, rooms.
  - "Remove from favorites" button that calls DELETE /api/favorites/:apartmentId.
  - After delete, remove card from grid dynamically.
- Handle empty state: "No favorite apartments yet."
- Pagination: show limit/offset controls.
- Clicking card navigates to /apartments/[id].

Use ApartmentCard component (already built) and add a variant prop for the remove button.
</context>

<task>
Generate:
- src/routes/favorites/+page.svelte

Make it reusable of existing ApartmentCard component. Include proper error handling and JWT auth.
</task>
```

---

## 7. Layout Components (Header + Footer)

**Objective**: Create reusable layout components used across all pages.

**Coverage**:
- Responsive header with navigation and auth status
- Footer with links and branding
- Navigation menu for authenticated/unauthenticated users

**Generated Files**: 2 components
- `src/lib/components/Layout/Header.svelte`
- `src/lib/components/Layout/Footer.svelte`

### Prompt to Copy:

```text
<context>
Objective: Build reusable header and footer layout components that will wrap all pages.

Requirements:

1) src/lib/components/Layout/Header.svelte
- Logo/brand name (SichrPlace) left-aligned.
- Navigation menu (center):
  - If not authenticated:
    - Home, Search, Login, Register links.
  - If authenticated:
    - Home, Apartments, Profile, Bookings, Favorites, Messages, Notifications (bell icon).
- Right-aligned actions:
  - If authenticated:
    - Notify bell component.
    - User dropdown menu (name, logout).
  - If not authenticated:
    - Login, Register buttons.
- Responsive: hamburger menu for mobile.
- Use SvelteKit's <a href> for navigation (not plain <a>).

2) src/lib/components/Layout/Footer.svelte
- Logo/brand.
- Links: About, Terms, Privacy, Contact.
- Copyright text.
- Simple, clean design.

3) Auth awareness:
- Read JWT token from localStorage to determine authenticated state.
- Logout: clear token from localStorage and redirect to home.

Use the navigation structure as per your FRONTEND-API-SQL-MAPPING target routes.
</context>

<task>
Generate:
- src/lib/components/Layout/Header.svelte
- src/lib/components/Layout/Footer.svelte

Make them modular and reusable across all pages. Include proper styling (CSS in <style> blocks or Tailwind if available).
</task>
```

---

## Quick Reference: Which Prompt to Use

| Feature | Prompt # | When to Use |
|---------|----------|------------|
| **Initial setup** | 0 | Paste once at the start of any Copilot conversation |
| **Landing + Search** | 1 | Building search functionality and listing page |
| **Apartment Detail** | 2 | Building detail view, favorites, viewing requests |
| **Auth** | 3 | Building login/register pages and token management |
| **Profile + Recommendations** | 4 | Building user profile and matching algorithm UI |
| **Messages + Notifications** | 5 | Building chat and notification system |
| **Favorites List** | 6 | Building dedicated favorites page |
| **Layout** | 7 | Building reusable header/footer components |

---

## Usage Workflow

1. **First Time Setup**:
   ```
   1. Copy Prompt #0 (Global Context) into Copilot chat
   2. Copy Prompt #7 (Layout Components) 
   3. Paste layouts into /src/lib/components/Layout/
   ```

2. **Auth System**:
   ```
   1. Copy Prompt #3 (Authentication)
   2. Paste into /src/routes/auth/
   3. Test login/register with backend
   ```

3. **Core Features** (choose order):
   ```
   - Prompt #1: Landing + Search
   - Prompt #2: Apartment Detail + Viewing
   - Prompt #4: Profile + Recommendations
   - Prompt #5: Messages + Notifications
   - Prompt #6: Favorites
   ```

---

## Tips for Best Results

- **Always paste Prompt #0 first** in any new Copilot session
- **Copy entire `<context>...<task>` blocks** - don't paraphrase
- **Paste code directly** into your SvelteKit project (files go where indicated)
- **Test as you build** - each prompt targets specific endpoints/tables
- **Refer to FRONTEND-API-SQL-MAPPING.md** if generated code seems misaligned with your backend
- **API endpoints are frozen** - don't ask Copilot to change them

---

## Generated Code Checklist

After pasting any generated code, verify:

- [ ] All API endpoints match the docs
- [ ] Field names match (apartmentId, not apartment_id)
- [ ] JWT token is included in Authorization headers for protected routes
- [ ] No TypeScript (use JSDoc comments instead)
- [ ] SvelteKit `+page.svelte` format (imports, reactive data, onMount)
- [ ] fetch() uses '/api/...' paths (not full URLs)
- [ ] Error handling for network/server errors
- [ ] Loading states (isLoading, isSending) for async operations

---

**Document Created**: February 12, 2026  
**Status**: Ready for Copilot use  
**Next Step**: Choose your first feature above and start building!
