# SichrPlace-v2: HTML Reference Pages

**Purpose**: Map each Svelte route to MSSQL database tables and document the exact data flow with field names.

This document provides HTML-tagged templates showing:
1. **Page name** (Svelte route)
2. **SQL tables** involved
3. **API endpoint** called
4. **Request/response fields** with exact names
5. **Frontend UI elements** and their data bindings

---

## 1. Landing Page / Home

**Svelte Route**: `src/routes/+page.svelte`

**Purpose**: Entry point with hero section and search form.

### SQL Tables Involved
- `Apartments` (read-only, for search preview)

### API Endpoints Called
- `GET /api/apartments?city=X&minPrice=Y&maxPrice=Z&minRooms=R&furnished=F&petFriendly=P&limit=6` (preview listings, optional)

### HTML Structure with Data Bindings

```html
<!DOCTYPE html>
<html>
<head>
  <title>SichrPlace - Find Your Home</title>
</head>
<body>

<!-- HERO SECTION: No database calls, static -->
<section class="hero">
  <h1>Find Your Perfect Apartment</h1>
  <p>Secure, transparent apartment viewing in Aachen</p>
</section>

<!-- SEARCH FORM: Binds to SearchForm component -->
<section class="search-form">
  <form>
    <!-- Form field: city (text input) -->
    <input type="text" name="city" placeholder="City, e.g., Aachen" />
    
    <!-- Form field: minPrice (number input) -->
    <!-- SQL mapping: Apartments.MonthlyRentEUR >= minPrice -->
    <input type="number" name="minPrice" placeholder="Min price (EUR)" min="0" max="10000" />
    
    <!-- Form field: maxPrice (number input) -->
    <!-- SQL mapping: Apartments.MonthlyRentEUR <= maxPrice -->
    <input type="number" name="maxPrice" placeholder="Max price (EUR)" min="0" max="10000" />
    
    <!-- Form field: minRooms (number input) -->
    <!-- SQL mapping: Apartments.Rooms >= minRooms -->
    <input type="number" name="minRooms" placeholder="Min rooms" min="0" max="50" />
    
    <!-- Form field: furnished (checkbox) -->
    <!-- SQL mapping: Apartments.Furnished = 1 (if checked) -->
    <input type="checkbox" name="furnished" /> Furnished
    
    <!-- Form field: petFriendly (checkbox) -->
    <!-- SQL mapping: Apartments.PetsAllowed = 1 (if checked) -->
    <input type="checkbox" name="petFriendly" /> Pet Friendly
    
    <button type="submit">Search</button>
  </form>
</section>

<!-- FEATURED LISTINGS: Optional preview (GET /api/apartments?limit=6) -->
<section class="featured-listings">
  <h2>Featured Apartments</h2>
  <div class="apartment-cards">
    <!-- Loop through apartments array from API response -->
    <!-- Each apartment from Apartments table -->
    {#each apartments as apt}
      <div class="apartment-card">
        <!-- SQL field: Apartments.Id -->
        <a href="/apartments/{apt.id}">
          <!-- SQL field: Apartments.Images (first image) -->
          <img src="{apt.images[0]}" alt="{apt.title}" />
          
          <!-- SQL field: Apartments.Title -->
          <h3>{apt.title}</h3>
          
          <!-- SQL field: Apartments.Address, Apartments.City -->
          <p class="address">{apt.address}, {apt.city}</p>
          
          <!-- SQL field: Apartments.MonthlyRentEUR -->
          <p class="price">EUR {apt.monthlyRentEUR}/month</p>
          
          <!-- SQL field: Apartments.Rooms -->
          <span class="badge">{apt.rooms} rooms</span>
          
          <!-- SQL field: Apartments.Furnished (BIT) -->
          {#if apt.furnished}
            <span class="badge furnished">Furnished</span>
          {/if}
          
          <!-- SQL field: Apartments.PetsAllowed (BIT) -->
          {#if apt.petsAllowed}
            <span class="badge pets">Pets OK</span>
          {/if}
        </a>
      </div>
    {/each}
  </div>
</section>

</body>
</html>
```

### Data Flow Diagram

```
User fills SearchForm
  ↓
Form submits with params: { city, minPrice, maxPrice, minRooms, furnished, petFriendly }
  ↓
Svelte navigates to /apartments?city=...&minPrice=...
  ↓
apartments/+page.svelte loads and calls GET /api/apartments?city=...&minPrice=...
  ↓
Backend queries: SELECT * FROM Apartments WHERE City=? AND MonthlyRentEUR BETWEEN ? AND ? ...
  ↓
Response: { results: [...apartments], soft: boolean }
  ↓
Frontend maps response to apartment cards with title, price, rooms, furnished, pets
```

---

## 2. Authentication: Login Page

**Svelte Route**: `src/routes/auth/login/+page.svelte`

**Purpose**: User authentication and JWT token issuance.

### SQL Tables Involved
- `Users` (read, password verification)

### API Endpoint Called
- `POST /api/auth/login` - Request body: `{ email, password }`, Response: `{ success, token, user: { id, email, firstName, lastName, role } }`

### HTML Structure with Data Bindings

```html
<!DOCTYPE html>
<html>
<head>
  <title>Login - SichrPlace</title>
</head>
<body>

<section class="login-container">
  <h1>Sign In to Your Account</h1>
  
  <form on:submit|preventDefault={handleLogin}>
    <!-- Form field: email (text input) -->
    <!-- SQL mapping: Users.Email (search by email, UNIQUE constraint) -->
    <label>
      Email
      <input 
        type="email" 
        bind:value={email} 
        required 
        placeholder="your@email.com"
      />
    </label>
    
    <!-- Form field: password (password input) -->
    <!-- SQL mapping: Users.PasswordHash (bcrypt verified) -->
    <label>
      Password
      <input 
        type="password" 
        bind:value={password} 
        required 
        placeholder="••••••••"
      />
    </label>
    
    {#if errorMessage}
      <div class="error">{errorMessage}</div>
    {/if}
    
    <button type="submit" disabled={isLoading}>
      {isLoading ? 'Signing in...' : 'Sign In'}
    </button>
  </form>
  
  <p>Don't have an account? <a href="/auth/register">Register here</a></p>
</section>

<script>
  let email = '';
  let password = '';
  let isLoading = false;
  let errorMessage = '';
  
  async function handleLogin() {
    isLoading = true;
    errorMessage = '';
    
    try {
      // POST /api/auth/login
      // Request body: { email, password }
      const response = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password })
      });
      
      // Response body: { success, token, user: { id, email, firstName, lastName, role } }
      const data = await response.json();
      
      if (response.ok) {
        // Store JWT token in localStorage as 'token'
        localStorage.setItem('token', data.token);
        
        // Save user role to localStorage for role-based routing
        localStorage.setItem('userRole', data.user.role);
        
        // Redirect based on SQL field: Users.Role (applicant | landlord)
        if (data.user.role === 'applicant') {
          window.location.href = '/applicant';
        } else if (data.user.role === 'landlord') {
          window.location.href = '/landlord-dashboard'; // (if implemented)
        }
      } else {
        // Backend returns 401 for invalid credentials
        // or 403 for unverified email
        errorMessage = data.message || 'Login failed';
      }
    } catch (error) {
      errorMessage = 'Network error: ' + error.message;
    } finally {
      isLoading = false;
    }
  }
</script>

</body>
</html>
```

### Data Flow Diagram

```
User enters email + password
  ↓
Form submits POST /api/auth/login with { email, password }
  ↓
Backend queries: SELECT * FROM Users WHERE Email = ?
  ↓
Backend bcrypt.compare(password, Users.PasswordHash)
  ↓
If valid:
  - Generate JWT with payload: { userId: Users.Id, role: Users.Role }
  - Return 200 { token, user: { id, email, firstName, lastName, role } }
  ↓
Frontend stores token in localStorage
  ↓
Frontend checks Users.Role and redirects to /applicant or /landlord-dashboard
```

---

## 3. Authentication: Register Page

**Svelte Route**: `src/routes/auth/register/+page.svelte`

**Purpose**: New user account creation.

### SQL Tables Involved
- `Users` (write new record with email verification)

### API Endpoint Called
- `POST /api/auth/register` - Request: `{ firstName, lastName, email, password, phone, role }`, Response: `{ success, userId, message }`

### HTML Structure with Data Bindings

```html
<!DOCTYPE html>
<html>
<head>
  <title>Register - SichrPlace</title>
</head>
<body>

<section class="register-container">
  <h1>Create Your Account</h1>
  
  <form on:submit|preventDefault={handleRegister}>
    <!-- Form field: firstName (text input) -->
    <!-- SQL mapping: Users.FirstName (string, 2-100 chars) -->
    <label>
      First Name
      <input 
        type="text" 
        bind:value={firstName} 
        required 
        minlength="2"
        maxlength="100"
      />
    </label>
    
    <!-- Form field: lastName (text input) -->
    <!-- SQL mapping: Users.LastName (string, 2-100 chars) -->
    <label>
      Last Name
      <input 
        type="text" 
        bind:value={lastName} 
        required 
        minlength="2"
        maxlength="100"
      />
    </label>
    
    <!-- Form field: email (email input) -->
    <!-- SQL mapping: Users.Email (UNIQUE constraint, must be unique) -->
    <label>
      Email
      <input 
        type="email" 
        bind:value={email} 
        required 
      />
    </label>
    
    <!-- Form field: phone (tel input, optional) -->
    <!-- SQL mapping: Users.Phone (optional, string) -->
    <label>
      Phone (optional)
      <input 
        type="tel" 
        bind:value={phone} 
        placeholder="+49..."
      />
    </label>
    
    <!-- Form field: password (password input) -->
    <!-- SQL mapping: Users.PasswordHash (bcrypt hashed, min 8 chars, must have number + uppercase) -->
    <label>
      Password (min 8 chars, include number and uppercase)
      <input 
        type="password" 
        bind:value={password} 
        required 
        minlength="8"
      />
    </label>
    
    <!-- Form field: confirmPassword (password input, client-side validation) -->
    <label>
      Confirm Password
      <input 
        type="password" 
        bind:value={confirmPassword} 
        required 
      />
    </label>
    
    <!-- Form field: role (radio or select) -->
    <!-- SQL mapping: Users.Role (enum: applicant | landlord) -->
    <fieldset>
      <legend>I'm a:</legend>
      <label>
        <input 
          type="radio" 
          bind:group={role} 
          value="applicant"
        />
        Apartment Seeker (Tenant)
      </label>
      <label>
        <input 
          type="radio" 
          bind:group={role} 
          value="landlord"
        />
        Property Owner (Landlord)
      </label>
    </fieldset>
    
    <!-- Form field: terms (checkbox, required) -->
    <label>
      <input 
        type="checkbox" 
        bind:checked={acceptTerms} 
        required 
      />
      I agree to Terms of Service and Privacy Policy
    </label>
    
    {#if errorMessage}
      <div class="error">{errorMessage}</div>
    {/if}
    
    {#if successMessage}
      <div class="success">{successMessage}</div>
    {/if}
    
    <button type="submit" disabled={isLoading}>
      {isLoading ? 'Creating account...' : 'Register'}
    </button>
  </form>
  
  <p>Already have an account? <a href="/auth/login">Login here</a></p>
</section>

<script>
  let firstName = '';
  let lastName = '';
  let email = '';
  let phone = '';
  let password = '';
  let confirmPassword = '';
  let role = 'applicant';
  let acceptTerms = false;
  let isLoading = false;
  let errorMessage = '';
  let successMessage = '';
  
  async function handleRegister() {
    // Client-side validation
    if (password !== confirmPassword) {
      errorMessage = 'Passwords do not match';
      return;
    }
    
    isLoading = true;
    errorMessage = '';
    successMessage = '';
    
    try {
      // POST /api/auth/register
      // Request body: { firstName, lastName, email, password, phone, role }
      const response = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          firstName,
          lastName,
          email,
          password,
          phone: phone || null,
          role
        })
      });
      
      // Response body: { success, userId, message }
      const data = await response.json();
      
      if (response.ok) {
        successMessage = 'Account created! Check your email to verify.';
        // Optionally redirect to login after delay
        setTimeout(() => {
          window.location.href = '/auth/login';
        }, 2000);
      } else if (response.status === 409) {
        // Duplicate email
        errorMessage = 'Email already registered';
      } else if (response.status === 400) {
        // Validation error
        errorMessage = data.message || 'Registration failed';
      } else {
        errorMessage = 'An error occurred';
      }
    } catch (error) {
      errorMessage = 'Network error: ' + error.message;
    } finally {
      isLoading = false;
    }
  }
</script>

</body>
</html>
```

### Data Flow Diagram

```
User fills registration form
  ↓
Form submits POST /api/auth/register with { firstName, lastName, email, password, phone, role }
  ↓
Backend validates input (email format, password strength)
  ↓
Backend checks: SELECT COUNT(*) FROM Users WHERE Email = ? (409 if duplicate)
  ↓
Backend creates new Users record:
  INSERT INTO Users (Email, FirstName, LastName, Phone, PasswordHash, Role, IsVerified, CreatedAt)
  VALUES (?, ?, ?, ?, bcrypt(?), ?, 0, NOW())
  ↓
Backend sends verification email with JWT token (24h expiry)
  ↓
Frontend shows success message, redirects to login
```

---

## 4. Apartment Search / Listing Page

**Svelte Route**: `src/routes/apartments/+page.svelte`

**Purpose**: Display filtered apartment listings with pagination.

### SQL Tables Involved
- `Apartments` (read, filtered by query params)
- `Users` (optional, read for landlord info in extended view)

### API Endpoint Called
- `GET /api/apartments?city=X&minPrice=Y&maxPrice=Z&minRooms=R&furnished=F&petFriendly=P&limit=12&offset=0`

### HTML Structure with Data Bindings

```html
<!DOCTYPE html>
<html>
<head>
  <title>Find Apartments - SichrPlace</title>
</head>
<body>

<section class="search-container">
  <!-- Reuse SearchForm component -->
  <SearchForm 
    initialValues={filterParams}
    on:submit={handleFilterChange}
  />
</section>

<section class="listings-container">
  <h2>Available Apartments</h2>
  
  {#if isLoading}
    <div class="loading">Loading apartments...</div>
  {:else if apartments.length === 0}
    <div class="empty-state">
      <p>No apartments found matching your criteria.</p>
      <p>Try adjusting your filters.</p>
    </div>
  {:else}
    <div class="apartment-grid">
      <!-- Loop through apartments array from API response -->
      {#each apartments as apt (apt.id)}
        <div class="apartment-card">
          <!-- SQL field: Apartments.Id (primary key) -->
          <a href="/apartments/{apt.id}" class="card-link">
            <!-- SQL field: Apartments.Images (array of URLs) -->
            {#if apt.images && apt.images.length > 0}
              <img src="{apt.images[0]}" alt="{apt.title}" loading="lazy" />
            {:else}
              <div class="no-image">No image</div>
            {/if}
            
            <!-- SQL field: Apartments.Title -->
            <h3>{apt.title}</h3>
            
            <!-- SQL field: Apartments.Address + Apartments.City -->
            <p class="location">{apt.address}, {apt.city}</p>
            
            <!-- SQL field: Apartments.MonthlyRentEUR -->
            <p class="price">EUR {apt.monthlyRentEUR}
              {#if apt.utilitiesIncluded}
                <span class="badge">Utilities included</span>
              {/if}
            </p>
            
            <div class="specs">
              <!-- SQL field: Apartments.Rooms -->
              <span class="spec">🛏️ {apt.rooms} rooms</span>
              
              <!-- SQL field: Apartments.SizeSqm -->
              {#if apt.sizeSqm}
                <span class="spec">📐 {apt.sizeSqm}m²</span>
              {/if}
              
              <!-- SQL field: Apartments.Furnished -->
              {#if apt.furnished}
                <span class="spec-badge furnished">Furnished</span>
              {/if}
              
              <!-- SQL field: Apartments.PetsAllowed -->
              {#if apt.petsAllowed}
                <span class="spec-badge pets">Pets OK</span>
              {/if}
            </div>
          </a>
        </div>
      {/each}
    </div>
    
    <!-- Pagination controls -->
    {#if totalCount > limit}
      <div class="pagination">
        <!-- SQL pagination: SELECT COUNT(*) FROM Apartments WHERE ... -->
        <p>Showing {offset + 1}-{Math.min(offset + limit, totalCount)} of {totalCount}</p>
        
        {#if offset > 0}
          <button on:click={() => changePage(offset - limit)}>← Previous</button>
        {/if}
        
        {#if offset + limit < totalCount}
          <button on:click={() => changePage(offset + limit)}>Next →</button>
        {/if}
      </div>
    {/if}
  {/if}
</section>

<script>
  import { page } from '$app/stores';
  import SearchForm from '$lib/components/SearchForm.svelte';
  
  let apartments = [];
  let isLoading = false;
  let totalCount = 0;
  let limit = 12;
  let offset = 0;
  let filterParams = {};
  
  // Parse URL query params on mount
  onMount(async => {
    const params = new URLSearchParams($page.url.search);
    filterParams = {
      city: params.get('city') || '',
      minPrice: params.get('minPrice') || '',
      maxPrice: params.get('maxPrice') || '',
      minRooms: params.get('minRooms') || '',
      furnished: params.get('furnished') === 'true',
      petFriendly: params.get('petFriendly') === 'true',
      limit: params.get('limit') || limit,
      offset: params.get('offset') || offset
    };
    await fetchApartments();
  });
  
  async function fetchApartments() {
    isLoading = true;
    
    const queryString = new URLSearchParams({
      city: filterParams.city,
      minPrice: filterParams.minPrice,
      maxPrice: filterParams.maxPrice,
      minRooms: filterParams.minRooms,
      furnished: filterParams.furnished,
      petFriendly: filterParams.petFriendly,
      limit: limit,
      offset: offset
    }).toString();
    
    try {
      // GET /api/apartments?city=...&minPrice=...&limit=...&offset=...
      const response = await fetch(`/api/apartments?${queryString}`);
      const data = await response.json();
      
      apartments = data.results || [];
      totalCount = data.count || 0;
    } catch (error) {
      console.error('Error fetching apartments:', error);
    } finally {
      isLoading = false;
    }
  }
  
  function handleFilterChange(event) {
    filterParams = event.detail;
    offset = 0;
    
    // Update URL and fetch
    const params = new URLSearchParams(filterParams).toString();
    window.history.pushState({}, '', `/apartments?${params}`);
    fetchApartments();
  }
  
  function changePage(newOffset) {
    offset = newOffset;
    fetchApartments();
  }
</script>

</body>
</html>
```

### Data Flow Diagram

```
User arrives at /apartments?city=Aachen&minPrice=300&maxPrice=1000
  ↓
Svelte component reads $page.url.searchParams
  ↓
On mount, fetchApartments() is called with query params
  ↓
GET /api/apartments?city=Aachen&minPrice=300&maxPrice=1000&limit=12&offset=0
  ↓
Backend queries:
  SELECT * FROM Apartments
  WHERE City = 'Aachen'
  AND MonthlyRentEUR BETWEEN 300 AND 1000
  AND IsActive = 1
  ORDER BY CreatedAt DESC
  LIMIT 12 OFFSET 0
  ↓
Response: { results: [...], count: 47 }
  ↓
Frontend renders apartment-grid with pagination (pages of 12)
```

---

## 5. Apartment Detail Page

**Svelte Route**: `src/routes/apartments/[id]/+page.svelte`

**Purpose**: Show full apartment details and provide viewing request entry.

### SQL Tables Involved
- `Apartments` (read, by Id)
- `Users` (read, landlord info via LandlordId foreign key)
- `Favorites` (read/write, check if favorited)

### API Endpoints Called
- `GET /api/apartments/:id` - Returns full apartment DTO
- `POST /api/favorites` - Add to favorites (protected)
- `DELETE /api/favorites/:apartmentId` - Remove from favorites (protected)

### HTML Structure with Data Bindings

```html
<!DOCTYPE html>
<html>
<head>
  <title>{apartment.title} - SichrPlace</title>
</head>
<body>

<section class="detail-container">
  {#if isLoading}
    <div class="loading">Loading apartment details...</div>
  {:else if apartment}
    
    <!-- IMAGE GALLERY -->
    <section class="gallery">
      <!-- SQL field: Apartments.Images (array) -->
      {#if apartment.images && apartment.images.length > 0}
        <div class="main-image">
          <img src="{apartment.images[currentImageIndex]}" alt="{apartment.title}" />
        </div>
        <div class="thumbnails">
          {#each apartment.images as img, idx}
            <img 
              src="{img}" 
              alt="Thumbnail {idx + 1}" 
              class:active={idx === currentImageIndex}
              on:click={() => currentImageIndex = idx}
            />
          {/each}
        </div>
      {:else}
        <div class="no-gallery">No images available</div>
      {/if}
    </section>
    
    <!-- TITLE & HEADER -->
    <section class="header">
      <!-- SQL field: Apartments.Title -->
      <h1>{apartment.title}</h1>
      
      <!-- SQL field: Apartments.Address, Apartments.City, Apartments.PostalCode -->
      <p class="address">{apartment.address}, {apartment.postalCode} {apartment.city}</p>
      
      <!-- SQL field: Apartments.MonthlyRentEUR -->
      <p class="price">EUR {apartment.monthlyRentEUR}/month</p>
      
      <!-- Favorite button: uses POST /api/favorites and DELETE /api/favorites/:id -->
      <button 
        on:click={toggleFavorite}
        class="favorite-btn"
        class:favorited={isFavorited}
      >
        {isFavorited ? '❤️ Saved' : '🤍 Save to Favorites'}
      </button>
    </section>
    
    <!-- DESCRIPTION -->
    <section class="description">
      <!-- SQL field: Apartments.Description -->
      <h2>About This Apartment</h2>
      <p>{apartment.description}</p>
    </section>
    
    <!-- AMENITIES -->
    <section class="amenities">
      <h2>Amenities & Features</h2>
      <!-- SQL fields: Apartments.HasWashingMachine, HasDryer, HasDishwasher, etc. (BIT fields) -->
      <div class="amenities-grid">
        {#if apartment.hasWashingMachine}
          <div class="amenity">🧺 Washing Machine</div>
        {/if}
        {#if apartment.hasDryer}
          <div class="amenity">🌀 Dryer</div>
        {/if}
        {#if apartment.hasDishwasher}
          <div class="amenity">🍽️ Dishwasher</div>
        {/if}
        {#if apartment.hasWifi}
          <div class="amenity">📶 WiFi</div>
        {/if}
        {#if apartment.hasHeating}
          <div class="amenity">🔥 Heating</div>
        {/if}
        {#if apartment.hasAirCon}
          <div class="amenity">❄️ Air Conditioning</div>
        {/if}
        {#if apartment.hasPrivateBathroom}
          <div class="amenity">🚿 Private Bathroom</div>
        {/if}
        {#if apartment.wheelchairAccessible}
          <div class="amenity">♿ Wheelchair Accessible</div>
        {/if}
        {#if apartment.hasKitchen}
          <div class="amenity">🍳 Kitchen</div>
        {/if}
        {#if apartment.hasTV}
          <div class="amenity">📺 TV</div>
        {/if}
        {#if apartment.hasLift}
          <div class="amenity">🛗 Lift</div>
        {/if}
      </div>
    </section>
    
    <!-- PROPERTY DETAILS TABLE -->
    <section class="details-table">
      <h2>Property Details</h2>
      <table>
        <tr>
          <!-- SQL field: Apartments.PropertyType -->
          <td>Type</td>
          <td>{apartment.propertyType}</td>
        </tr>
        <tr>
          <!-- SQL field: Apartments.SizeSqm -->
          <td>Size</td>
          <td>{apartment.sizeSqm}m²</td>
        </tr>
        <tr>
          <!-- SQL field: Apartments.Rooms -->
          <td>Rooms</td>
          <td>{apartment.rooms}</td>
        </tr>
        <tr>
          <!-- SQL field: Apartments.SingleBeds -->
          <td>Single Beds</td>
          <td>{apartment.singleBeds || 0}</td>
        </tr>
        <tr>
          <!-- SQL field: Apartments.DoubleBeds -->
          <td>Double Beds</td>
          <td>{apartment.doubleBeds || 0}</td>
        </tr>
        <tr>
          <!-- SQL field: Apartments.Furnished -->
          <td>Furnished</td>
          <td>{apartment.furnished ? 'Yes' : 'No'}</td>
        </tr>
        <tr>
          <!-- SQL field: Apartments.PetsAllowed -->
          <td>Pets Allowed</td>
          <td>{apartment.petsAllowed ? 'Yes' : 'No'}</td>
        </tr>
        <tr>
          <!-- SQL field: Apartments.MoveInDate -->
          <td>Available From</td>
          <td>{formatDate(apartment.moveInDate)}</td>
        </tr>
        <tr>
          <!-- SQL field: Apartments.MoveOutDate -->
          <td>Available Until</td>
          <td>{apartment.moveOutDate ? formatDate(apartment.moveOutDate) : 'Flexible'}</td>
        </tr>
        <tr>
          <!-- SQL field: Apartments.MonthlyRentEUR -->
          <td>Monthly Rent</td>
          <td>EUR {apartment.monthlyRentEUR}</td>
        </tr>
        <tr>
          <!-- SQL field: Apartments.UtilitiesIncluded -->
          <td>Utilities Included</td>
          <td>{apartment.utilitiesIncluded ? 'Yes' : 'No'}</td>
        </tr>
        <tr>
          <!-- SQL field: Apartments.WifiIncluded -->
          <td>WiFi Included</td>
          <td>{apartment.wifiIncluded ? 'Yes' : 'No'}</td>
        </tr>
      </table>
    </section>
    
    <!-- LANDLORD CONTACT INFO -->
    <section class="landlord-info">
      <h2>Landlord Information</h2>
      <!-- SQL join: Users table via Apartments.LandlordId -->
      <div class="landlord-card">
        <!-- SQL field: Users.FirstName, Users.LastName -->
        <p><strong>{landlord.firstName} {landlord.lastName}</strong></p>
        
        <!-- SQL field: Users.Email -->
        <p>📧 {landlord.email}</p>
        
        <!-- SQL field: Users.Phone (if available) -->
        {#if landlord.phone}
          <p>📞 {landlord.phone}</p>
        {/if}
      </div>
    </section>
    
    <!-- REQUEST VIEWING BUTTON -->
    <section class="cta">
      {#if isLoggedIn}
        <a href="/booking?apartmentId={apartment.id}" class="btn btn-primary">
          Request a Viewing
        </a>
      {:else}
        <a href="/auth/login" class="btn btn-primary">
          Login to Request Viewing
        </a>
      {/if}
    </section>
    
  {/if}
</section>

<script>
  import { page } from '$app/stores';
  
  let apartment = null;
  let landlord = null;
  let isLoading = false;
  let isLoggedIn = false;
  let isFavorited = false;
  let currentImageIndex = 0;
  
  onMount(async () => {
    const apartmentId = $page.params.id;
    isLoggedIn = !!localStorage.getItem('token');
    await loadApartment(apartmentId);
    if (isLoggedIn) {
      await checkFavorite(apartmentId);
    }
  });
  
  async function loadApartment(apartmentId) {
    isLoading = true;
    try {
      // GET /api/apartments/:id
      const response = await fetch(`/api/apartments/${apartmentId}`);
      const data = await response.json();
      apartment = data.apartment;
      landlord = data.landlord; // Backend should return landlord info via join
    } catch (error) {
      console.error('Error loading apartment:', error);
    } finally {
      isLoading = false;
    }
  }
  
  async function checkFavorite(apartmentId) {
    try {
      // GET /api/favorites (returns user's favorite apartments)
      const token = localStorage.getItem('token');
      const response = await fetch('/api/favorites', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await response.json();
      isFavorited = data.favorites.some(fav => fav.apartmentId === apartmentId);
    } catch (error) {
      console.error('Error checking favorites:', error);
    }
  }
  
  async function toggleFavorite() {
    const token = localStorage.getItem('token');
    
    try {
      if (isFavorited) {
        // DELETE /api/favorites/:apartmentId
        const response = await fetch(`/api/favorites/${apartment.id}`, {
          method: 'DELETE',
          headers: { 'Authorization': `Bearer ${token}` }
        });
        if (response.ok) {
          isFavorited = false;
        }
      } else {
        // POST /api/favorites
        // Request body: { apartmentId }
        const response = await fetch(`/api/favorites`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`
          },
          body: JSON.stringify({ apartmentId: apartment.id })
        });
        if (response.ok || response.status === 409) {
          isFavorited = true;
        }
      }
    } catch (error) {
      console.error('Error toggling favorite:', error);
    }
  }
  
  function formatDate(dateString) {
    return new Date(dateString).toLocaleDateString('de-DE');
  }
</script>

</body>
</html>
```

### Data Flow Diagram

```
User navigates to /apartments/:id
  ↓
Svelte component reads route param: id
  ↓
On mount, calls GET /api/apartments/:id
  ↓
Backend queries:
  SELECT * FROM Apartments WHERE Id = ?
  JOIN Users ON Apartments.LandlordId = Users.Id
  ↓
Response: { apartment: {...}, landlord: {...} }
  ↓
Frontend loads apartment data, displays all amenity fields
  ↓
If logged in, checks GET /api/favorites to see if already saved
  ↓
User can click "Save to Favorites" (POST) or "Request Viewing" (navigate to /booking)
```

---

## 6. Booking/Viewing Request Page

**Svelte Route**: `src/routes/booking/+page.svelte`

**Purpose**: Submit a viewing request for an apartment.

### SQL Tables Involved
- `Apartments` (read for display)
- `ViewingRequests` (write new record)

### API Endpoints Called
- `GET /api/apartments/:id` - Get apartment summary
- `POST /api/viewing-requests` - Submit viewing request (protected)

### HTML Structure with Data Bindings

```html
<!DOCTYPE html>
<html>
<head>
  <title>Request Viewing - SichrPlace</title>
</head>
<body>

<section class="booking-container">
  <h1>Request a Viewing</h1>
  
  {#if apartment}
    <!-- APARTMENT SUMMARY -->
    <div class="apartment-summary">
      <h2>{apartment.title}</h2>
      <p>{apartment.address}, {apartment.city}</p>
      <p class="price">EUR {apartment.monthlyRentEUR}/month</p>
    </div>
    
    <!-- BOOKING FORM -->
    <form on:submit|preventDefault={handleSubmit}>
      <!-- Form field: viewingDate (datetime-local input) -->
      <!-- SQL mapping: ViewingRequests.ViewingDate (ISO date string) -->
      <label>
        Preferred Viewing Date & Time *
        <input 
          type="datetime-local" 
          bind:value={viewingDate} 
          required
        />
      </label>
      
      <!-- Form field: notes (textarea, optional) -->
      <!-- SQL mapping: ViewingRequests.Notes (text, optional) -->
      <label>
        Questions or Notes (optional)
        <textarea 
          bind:value={notes} 
          placeholder="Any questions for the landlord?"
          rows="4"
        ></textarea>
      </label>
      
      {#if errorMessage}
        <div class="error">{errorMessage}</div>
      {/if}
      
      {#if successMessage}
        <div class="success">{successMessage}</div>
      {/if}
      
      <button type="submit" disabled={isLoading}>
        {isLoading ? 'Submitting...' : 'Request Viewing'}
      </button>
    </form>
  {:else}
    <div class="error">Apartment not found</div>
  {/if}
</section>

<script>
  import { page } from '$app/stores';
  
  let apartment = null;
  let viewingDate = '';
  let notes = '';
  let isLoading = false;
  let errorMessage = '';
  let successMessage = '';
  
  onMount(async () => {
    const apartmentId = $page.url.searchParams.get('apartmentId');
    if (apartmentId) {
      await loadApartment(apartmentId);
    } else {
      errorMessage = 'No apartment selected';
    }
  });
  
  async function loadApartment(apartmentId) {
    try {
      // GET /api/apartments/:id (summary only)
      const response = await fetch(`/api/apartments/${apartmentId}`);
      const data = await response.json();
      apartment = data.apartment;
    } catch (error) {
      errorMessage = 'Could not load apartment details';
    }
  }
  
  async function handleSubmit() {
    isLoading = true;
    errorMessage = '';
    successMessage = '';
    
    const token = localStorage.getItem('token');
    
    try {
      // POST /api/viewing-requests
      // Request body: { apartmentId, viewingDate, notes }
      const response = await fetch('/api/viewing-requests', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          apartmentId: apartment.id,
          viewingDate: new Date(viewingDate).toISOString(),
          notes: notes || null
        })
      });
      
      // Response body: { success, requestId, status: 'pending' }
      const data = await response.json();
      
      if (response.ok) {
        successMessage = 'Viewing request submitted! You will receive a confirmation email shortly.';
        
        // Reset form
        viewingDate = '';
        notes = '';
        
        // Redirect after 2s
        setTimeout(() => {
          window.location.href = '/booking-requests';
        }, 2000);
      } else if (response.status === 400) {
        errorMessage = data.message || 'Invalid request';
      } else {
        errorMessage = 'An error occurred';
      }
    } catch (error) {
      errorMessage = 'Network error: ' + error.message;
    } finally {
      isLoading = false;
    }
  }
</script>

</body>
</html>
```

### Data Flow Diagram

```
User navigates to /booking?apartmentId=abc123
  ↓
Svelte component reads query param: apartmentId
  ↓
On mount, fetches GET /api/apartments/:id for display
  ↓
User fills form: viewingDate, notes
  ↓
Form submits POST /api/viewing-requests with:
  { apartmentId, viewingDate (ISO), notes }
  + Authorization Bearer token
  ↓
Backend inserts into ViewingRequests:
  INSERT INTO ViewingRequests
  (Id, ApartmentId, ApplicantId, ViewingDate, Notes, Status, CreatedAt)
  VALUES (NEWID(), ?, ?, ?, ?, 'pending', NOW())
  ↓
Backend sends confirmation email via emailService
  ↓
Response: { requestId, status: 'pending' }
  ↓
Frontend shows success and redirects to /booking-requests dashboard
```

---

## 7. Applicant Profile Page

**Svelte Route**: `src/routes/applicant/+page.svelte`

**Purpose**: Manage applicant profile, preferences, and employment info.

### SQL Tables Involved
- `Users` (read/write for name, email, phone)
- `ApplicantProfiles` (read/write for employment, preferences)

### API Endpoints Called
- `GET /api/applicant/profile` - Fetch profile (protected)
- `PUT /api/applicant/profile` - Update profile (protected)

### HTML Structure with Data Bindings

```html
<!DOCTYPE html>
<html>
<head>
  <title>My Profile - SichrPlace</title>
</head>
<body>

<section class="profile-container">
  <h1>My Profile</h1>
  
  {#if isLoading}
    <div class="loading">Loading profile...</div>
  {:else if profile}
    <form on:submit|preventDefault={handleSave}>
      
      <!-- PERSONAL INFO SECTION -->
      <fieldset>
        <legend>Personal Information</legend>
        
        <!-- SQL field: Users.FirstName -->
        <label>
          First Name
          <input 
            type="text" 
            bind:value={profile.firstName} 
            required
            minlength="2"
          />
        </label>
        
        <!-- SQL field: Users.LastName -->
        <label>
          Last Name
          <input 
            type="text" 
            bind:value={profile.lastName} 
            required
            minlength="2"
          />
        </label>
        
        <!-- SQL field: Users.Email (readonly, set at register) -->
        <label>
          Email (cannot change)
          <input 
            type="email" 
            value={profile.email} 
            disabled
          />
        </label>
        
        <!-- SQL field: Users.Phone -->
        <label>
          Phone
          <input 
            type="tel" 
            bind:value={profile.phone} 
          />
        </label>
      </fieldset>
      
      <!-- EMPLOYMENT SECTION -->
      <fieldset>
        <legend>Employment & Income</legend>
        
        <!-- SQL field: ApplicantProfiles.EmploymentStatus -->
        <label>
          Employment Status
          <select bind:value={profile.employmentStatus} required>
            <option value="">-- Select --</option>
            <option value="student">Student</option>
            <option value="employed">Employed</option>
            <option value="self-employed">Self-Employed</option>
            <option value="unemployed">Unemployed</option>
            <option value="retired">Retired</option>
          </select>
        </label>
        
        <!-- SQL field: ApplicantProfiles.MonthlyIncome -->
        <label>
          Monthly Income (EUR)
          <input 
            type="number" 
            bind:value={profile.monthlyIncome} 
            min="0"
            step="100"
          />
        </label>
        
        <!-- SQL field: ApplicantProfiles.Occupation (custom text) -->
        <label>
          Occupation / Field
          <input 
            type="text" 
            bind:value={profile.occupation}
            placeholder="e.g., Software Engineer, Student"
          />
        </label>
      </fieldset>
      
      <!-- PREFERENCES SECTION -->
      <fieldset>
        <legend>Housing Preferences</legend>
        
        <!-- SQL field: ApplicantProfiles.PreferredCities (string, comma-separated) -->
        <label>
          Preferred Cities
          <input 
            type="text" 
            bind:value={profile.preferredCities}
            placeholder="e.g., Aachen, Cologne"
          />
        </label>
        
        <!-- SQL field: ApplicantProfiles.DesiredRooms -->
        <label>
          Desired Rooms
          <input 
            type="number" 
            bind:value={profile.desiredRooms} 
            min="0"
            max="10"
          />
        </label>
        
        <!-- SQL field: ApplicantProfiles.MoveInDate -->
        <label>
          Preferred Move-In Date
          <input 
            type="date" 
            bind:value={profile.moveInDate} 
          />
        </label>
        
        <!-- SQL field: ApplicantProfiles.Preferences (JSON object, flexible storage) -->
        <label>
          Additional Preferences (notes)
          <textarea 
            bind:value={profile.preferencesNotes}
            placeholder="e.g., Need kitchen, quiet neighborhood, etc."
            rows="3"
          ></textarea>
        </label>
      </fieldset>
      
      {#if errorMessage}
        <div class="error">{errorMessage}</div>
      {/if}
      
      {#if successMessage}
        <div class="success">{successMessage}</div>
      {/if}
      
      <button type="submit" disabled={isLoading}>
        {isLoading ? 'Saving...' : 'Save Profile'}
      </button>
    </form>
    
    <!-- DASHBOARD LINKS -->
    <div class="profile-actions">
      <a href="/booking-requests" class="btn">
        View My Viewing Requests
      </a>
      <a href="/favorites" class="btn">
        View My Favorites
      </a>
      <a href="/messages" class="btn">
        Messages
      </a>
      <a href="/recommendations" class="btn">
        Get Recommendations
      </a>
    </div>
  {/if}
</section>

<script>
  let profile = null;
  let isLoading = false;
  let errorMessage = '';
  let successMessage = '';
  
  onMount(async () => {
    await loadProfile();
  });
  
  async function loadProfile() {
    isLoading = true;
    const token = localStorage.getItem('token');
    
    try {
      // GET /api/applicant/profile
      const response = await fetch('/api/applicant/profile', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      
      // Response body: profile DTO with all ApplicantProfiles fields
      const data = await response.json();
      profile = data.profile;
    } catch (error) {
      errorMessage = 'Could not load profile';
      console.error(error);
    } finally {
      isLoading = false;
    }
  }
  
  async function handleSave() {
    isLoading = true;
    errorMessage = '';
    successMessage = '';
    
    const token = localStorage.getItem('token');
    
    try {
      // PUT /api/applicant/profile
      // Request body: updated profile object
      const response = await fetch('/api/applicant/profile', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(profile)
      });
      
      if (response.ok) {
        successMessage = 'Profile saved successfully!';
      } else {
        errorMessage = 'Failed to save profile';
      }
    } catch (error) {
      errorMessage = 'Network error: ' + error.message;
    } finally {
      isLoading = false;
    }
  }
</script>

</body>
</html>
```

### Data Flow Diagram

```
User navigates to /applicant
  ↓
On mount, calls GET /api/applicant/profile (protected with JWT)
  ↓
Backend queries:
  SELECT u.*, ap.* FROM Users u
  LEFT JOIN ApplicantProfiles ap ON u.Id = ap.UserId
  WHERE u.Id = ?
  ↓
Response: { profile: { firstName, lastName, email, ..., employmentStatus, monthlyIncome, ... } }
  ↓
Frontend populates form with all fields from Users and ApplicantProfiles tables
  ↓
User edits form and clicks "Save"
  ↓
Submits PUT /api/applicant/profile with updated profile
  ↓
Backend updates:
  UPDATE Users SET FirstName = ?, LastName = ?, Phone = ? WHERE Id = ?
  UPDATE ApplicantProfiles SET EmploymentStatus = ?, MonthlyIncome = ?, ... WHERE UserId = ?
  ↓
Response: { success }
  ↓
Frontend shows success message
```

---

## 8. Viewing Requests Dashboard

**Svelte Route**: `src/routes/booking-requests/+page.svelte` (or `/booking`)

**Purpose**: Display all viewing requests submitted by user.

### SQL Tables Involved
- `ViewingRequests` (read, filtered by ApplicantId)
- `Apartments` (read via foreign key)

### API Endpoints Called
- `GET /api/viewing-requests` - Fetch user's viewing requests (protected)

### HTML Structure with Data Bindings

```html
<!DOCTYPE html>
<html>
<head>
  <title>My Viewing Requests - SichrPlace</title>
</head>
<body>

<section class="booking-requests-container">
  <h1>My Viewing Requests</h1>
  
  {#if isLoading}
    <div class="loading">Loading...</div>
  {:else if requests.length === 0}
    <div class="empty-state">
      <p>You haven't made any viewing requests yet.</p>
      <a href="/apartments" class="btn">Browse Apartments</a>
    </div>
  {:else}
    <div class="requests-list">
      {#each requests as request (request.id)}
        <div class="request-card">
          <!-- SQL field: ViewingRequests.Id -->
          <!-- SQL field: ViewingRequests.ApartmentId (foreign key join) -->
          <a href="/apartments/{request.apartmentId}" class="apartment-link">
            <h3>{request.apartmentTitle}</h3>
            <p>{request.address}, {request.city}</p>
          </a>
          
          <div class="request-details">
            <!-- SQL field: ViewingRequests.ViewingDate -->
            <p>📅 Viewing Date: {formatDate(request.viewingDate)}</p>
            
            <!-- SQL field: ViewingRequests.Status (enum: pending, assigned, completed) -->
            <p>
              Status: 
              <span class="status-badge" class:pending={request.status === 'pending'} class:assigned={request.status === 'assigned'} class:completed={request.status === 'completed'}>
                {request.status}
              </span>
            </p>
            
            <!-- SQL field: ViewingRequests.Notes (optional) -->
            {#if request.notes}
              <p>Notes: {request.notes}</p>
            {/if}
            
            <!-- SQL field: ViewingRequests.CreatedAt -->
            <p class="created">Requested on {formatDate(request.createdAt)}</p>
            
            <!-- SQL field: ViewingRequests.VideoUrl (if available, status === 'completed') -->
            {#if request.videoUrl}
              <div class="video-section">
                <a href="{request.videoUrl}" target="_blank" class="btn btn-secondary">
                  Watch Viewing Video
                </a>
              </div>
            {/if}
            
            <!-- SQL field: ViewingRequests.ReportText (if available, status === 'completed') -->
            {#if request.reportText}
              <div class="report-section">
                <h4>Viewing Report</h4>
                <p>{request.reportText}</p>
              </div>
            {/if}
          </div>
        </div>
      {/each}
    </div>
  {/if}
</section>

<script>
  let requests = [];
  let isLoading = false;
  
  onMount(async () => {
    await loadRequests();
  });
  
  async function loadRequests() {
    isLoading = true;
    const token = localStorage.getItem('token');
    
    try {
      // GET /api/viewing-requests
      const response = await fetch('/api/viewing-requests', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      
      // Response body: array of viewing request objects
      const data = await response.json();
      requests = data.requests || [];
    } catch (error) {
      console.error('Error loading requests:', error);
    } finally {
      isLoading = false;
    }
  }
  
  function formatDate(dateString) {
    return new Date(dateString).toLocaleDateString('de-DE', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  }
</script>

</body>
</html>
```

### Data Flow Diagram

```
User navigates to /booking-requests
  ↓
On mount, calls GET /api/viewing-requests (protected with JWT)
  ↓
Backend queries:
  SELECT vr.*, a.Title, a.Address, a.City
  FROM ViewingRequests vr
  JOIN Apartments a ON vr.ApartmentId = a.Id
  WHERE vr.ApplicantId = ? (extracted from JWT)
  ORDER BY vr.CreatedAt DESC
  ↓
Response: { requests: [ { id, apartmentTitle, address, city, viewingDate, status, notes, videoUrl, reportText, ... } ] }
  ↓
Frontend renders request cards with status badges
  ↓
User can click apartment title to view detail, or watch video if status === 'completed'
```

---

## 9. Favorites Page

**Svelte Route**: `src/routes/favorites/+page.svelte`

**Purpose**: Display user's saved apartments.

### SQL Tables Involved
- `Favorites` (read, filtered by UserId)
- `Apartments` (read via foreign key)

### API Endpoints Called
- `GET /api/favorites` - Fetch user's favorites (protected)
- `DELETE /api/favorites/:apartmentId` - Remove favorite (protected)

### HTML Structure with Data Bindings

```html
<!DOCTYPE html>
<html>
<head>
  <title>My Favorites - SichrPlace</title>
</head>
<body>

<section class="favorites-container">
  <h1>❤️ Saved Apartments</h1>
  
  {#if isLoading}
    <div class="loading">Loading...</div>
  {:else if favorites.length === 0}
    <div class="empty-state">
      <p>You haven't saved any apartments yet.</p>
      <a href="/apartments" class="btn">Browse Apartments</a>
    </div>
  {:else}
    <!-- Count info -->
    <p class="count">You have {favorites.length} saved apartment{favorites.length !== 1 ? 's' : ''}</p>
    
    <div class="favorites-grid">
      {#each favorites as fav (fav.apartmentId)}
        <div class="favorite-card">
          <!-- SQL field: Apartments.Id -->
          <a href="/apartments/{fav.apartmentId}" class="card-link">
            <!-- SQL field: Apartments.Images -->
            {#if fav.images && fav.images.length > 0}
              <img src="{fav.images[0]}" alt="{fav.title}" />
            {:else}
              <div class="no-image">No image</div>
            {/if}
            
            <!-- SQL field: Apartments.Title -->
            <h3>{fav.title}</h3>
            
            <!-- SQL field: Apartments.Address, City -->
            <p class="location">{fav.address}, {fav.city}</p>
            
            <!-- SQL field: Apartments.MonthlyRentEUR -->
            <p class="price">EUR {fav.monthlyRentEUR}/month</p>
            
            <!-- SQL field: Apartments.Rooms, Furnished, PetsAllowed -->
            <div class="specs">
              <span>{fav.rooms} rooms</span>
              {#if fav.furnished}
                <span class="badge">Furnished</span>
              {/if}
              {#if fav.petsAllowed}
                <span class="badge">Pets OK</span>
              {/if}
            </div>
          </a>
          
          <!-- Remove from favorites button -->
          <button 
            class="remove-btn"
            on:click={() => removeFavorite(fav.apartmentId)}
            aria-label="Remove from favorites"
          >
            🗑️ Remove
          </button>
        </div>
      {/each}
    </div>
  {/if}
</section>

<script>
  let favorites = [];
  let isLoading = false;
  
  onMount(async () => {
    await loadFavorites();
  });
  
  async function loadFavorites() {
    isLoading = true;
    const token = localStorage.getItem('token');
    
    try {
      // GET /api/favorites
      const response = await fetch('/api/favorites', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      
      // Response body: array of favorite apartments
      const data = await response.json();
      favorites = data.favorites || [];
    } catch (error) {
      console.error('Error loading favorites:', error);
    } finally {
      isLoading = false;
    }
  }
  
  async function removeFavorite(apartmentId) {
    const token = localStorage.getItem('token');
    
    try {
      // DELETE /api/favorites/:apartmentId
      const response = await fetch(`/api/favorites/${apartmentId}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      
      if (response.ok) {
        // Remove from local list
        favorites = favorites.filter(fav => fav.apartmentId !== apartmentId);
      }
    } catch (error) {
      console.error('Error removing favorite:', error);
    }
  }
</script>

</body>
</html>
```

### Data Flow Diagram

```
User navigates to /favorites
  ↓
On mount, calls GET /api/favorites (protected with JWT)
  ↓
Backend queries:
  SELECT f.Id, a.* FROM Favorites f
  JOIN Apartments a ON f.ApartmentId = a.Id
  WHERE f.UserId = ? (from JWT)
  ORDER BY f.CreatedAt DESC
  ↓
Response: { favorites: [ { apartmentId, title, address, city, price, rooms, images, ... } ] }
  ↓
Frontend renders grid of apartment cards with "Remove" button
  ↓
User clicks "Remove" → DELETE /api/favorites/:apartmentId
  ↓
Backend deletes: DELETE FROM Favorites WHERE UserId = ? AND ApartmentId = ?
  ↓
Frontend removes card from list
```

---

## 10. Messages Page

**Svelte Route**: `src/routes/messages/+page.svelte`

**Purpose**: View conversations and send messages to other users.

### SQL Tables Involved
- `Messages` (read/write)
- `Users` (read for conversation partners)

### API Endpoints Called
- `GET /api/messages/conversations` - Get list of conversations (protected)
- `GET /api/messages/:userId` - Get messages with specific user (protected)
- `POST /api/messages` - Send a message (protected)

### HTML Structure with Data Bindings

```html
<!DOCTYPE html>
<html>
<head>
  <title>Messages - SichrPlace</title>
</head>
<body>

<section class="messages-container">
  <div class="messages-layout">
    
    <!-- LEFT: CONVERSATIONS LIST -->
    <aside class="conversations-sidebar">
      <h2>Conversations</h2>
      
      {#if conversations.length === 0}
        <p class="empty">No conversations yet</p>
      {:else}
        <div class="conversations-list">
          {#each conversations as conv (conv.userId)}
            <button 
              class="conversation-item"
              class:active={selectedUserId === conv.userId}
              on:click={() => selectConversation(conv.userId)}
            >
              <!-- SQL field: Users.firstName, Users.lastName (from conversation partner) -->
              <p class="name">{conv.userName}</p>
              
              <!-- SQL field: Messages.Content (preview of last message) -->
              <p class="preview">{conv.lastMessage}</p>
              
              <!-- SQL field: Messages.CreatedAt (for conversation partner) -->
              <p class="time">{formatTime(conv.lastMessageDate)}</p>
            </button>
          {/each}
        </div>
      {/if}
    </aside>
    
    <!-- RIGHT: MESSAGE THREAD -->
    <main class="messages-main">
      {#if selectedUserId}
        <div class="message-thread">
          <div class="thread-header">
            <!-- Conversation partner name -->
            <h3>{selectedConversationName}</h3>
          </div>
          
          <!-- MESSAGES DISPLAY -->
          <div class="messages-list">
            {#each messages as msg (msg.id)}
              <div class="message" class:sent={msg.senderId === currentUserId} class:received={msg.recipientId === currentUserId}>
                <!-- SQL field: Messages.Content -->
                <p class="content">{msg.content}</p>
                
                <!-- SQL field: Messages.CreatedAt -->
                <p class="timestamp">{formatTime(msg.createdAt)}</p>
              </div>
            {/each}
          </div>
          
          <!-- MESSAGE INPUT -->
          <form class="message-input-form" on:submit|preventDefault={sendMessage}>
            <input 
              type="text"
              bind:value={messageInput}
              placeholder="Type your message..."
              required
            />
            <button type="submit" disabled={isLoading}>Send</button>
          </form>
        </div>
      {:else}
        <div class="no-selection">
          <p>Select a conversation to start messaging</p>
        </div>
      {/if}
    </main>
    
  </div>
</section>

<script>
  let conversations = [];
  let messages = [];
  let selectedUserId = null;
  let selectedConversationName = '';
  let messageInput = '';
  let isLoading = false;
  let currentUserId = null;
  
  onMount(async () => {
    await loadConversations();
  });
  
  async function loadConversations() {
    const token = localStorage.getItem('token');
    
    try {
      // GET /api/messages/conversations
      const response = await fetch('/api/messages/conversations', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      
      // Response body: { conversations: [ { userId, userName, lastMessage, lastMessageDate, unreadCount } ] }
      const data = await response.json();
      conversations = data.conversations || [];
    } catch (error) {
      console.error('Error loading conversations:', error);
    }
  }
  
  async function selectConversation(userId) {
    selectedUserId = userId;
    const conv = conversations.find(c => c.userId === userId);
    selectedConversationName = conv?.userName || '';
    
    await loadMessages(userId);
  }
  
  async function loadMessages(userId) {
    const token = localStorage.getItem('token');
    
    try {
      // GET /api/messages/:userId
      const response = await fetch(`/api/messages/${userId}`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      
      // Response body: { messages: [...], currentUserId }
      const data = await response.json();
      messages = data.messages || [];
      currentUserId = data.currentUserId;
    } catch (error) {
      console.error('Error loading messages:', error);
    }
  }
  
  async function sendMessage() {
    if (!messageInput.trim()) return;
    
    isLoading = true;
    const token = localStorage.getItem('token');
    
    try {
      // POST /api/messages
      // Request body: { recipientId, content }
      const response = await fetch('/api/messages', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          recipientId: selectedUserId,
          content: messageInput
        })
      });
      
      if (response.ok) {
        // Clear input and reload messages
        messageInput = '';
        await loadMessages(selectedUserId);
      }
    } catch (error) {
      console.error('Error sending message:', error);
    } finally {
      isLoading = false;
    }
  }
  
  function formatTime(dateString) {
    const date = new Date(dateString);
    const today = new Date();
    if (date.toDateString() === today.toDateString()) {
      return date.toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' });
    } else {
      return date.toLocaleDateString('de-DE');
    }
  }
</script>

</body>
</html>
```

### Data Flow Diagram

```
User navigates to /messages
  ↓
On mount, calls GET /api/messages/conversations (protected with JWT)
  ↓
Backend queries:
  SELECT DISTINCT u.Id, u.FirstName, u.LastName, m.Content, m.CreatedAt
  FROM Messages m
  JOIN Users u ON (m.SenderId = u.Id OR m.RecipientId = u.Id)
  WHERE (m.SenderId = ? OR m.RecipientId = ?)
  GROUP BY u.Id, u.FirstName, u.LastName
  ORDER BY MAX(m.CreatedAt) DESC
  ↓
Response: { conversations: [ { userId, userName, lastMessage, lastMessageDate } ] }
  ↓
User clicks conversation → calls GET /api/messages/:userId
  ↓
Backend queries:
  SELECT * FROM Messages
  WHERE (SenderId = ? AND RecipientId = ?)
  OR (SenderId = ? AND RecipientId = ?)
  ORDER BY CreatedAt ASC
  ↓
Response: { messages: [...], currentUserId }
  ↓
Frontend displays message thread (sent right-aligned, received left-aligned)
  ↓
User types message and submits → POST /api/messages { recipientId, content }
  ↓
Backend inserts:
  INSERT INTO Messages (Id, SenderId, RecipientId, Content, IsRead, CreatedAt)
  VALUES (NEWID(), ?, ?, ?, 0, NOW())
  ↓
Frontend reloads messages to show new message in thread
```

---

## 11. Notifications Center

**Svelte Route**: `src/routes/notifications/+page.svelte`

**Purpose**: View all notifications (or integrate bell component into Header).

### SQL Tables Involved
- `Notifications` (read/update)

### API Endpoints Called
- `GET /api/notifications?filter=all|unread` - Fetch notifications (protected)
- `POST /api/notifications/:id/read` - Mark as read (protected)
- `POST /api/notifications/read-all` - Mark all as read (protected)

### HTML Structure with Data Bindings

```html
<!DOCTYPE html>
<html>
<head>
  <title>Notifications - SichrPlace</title>
</head>
<body>

<section class="notifications-container">
  <div class="notifications-header">
    <h1>Notifications</h1>
    
    {#if unreadCount > 0}
      <button on:click={markAllAsRead} class="mark-all-btn">
        Mark all as read
      </button>
    {/if}
  </div>
  
  {#if isLoading}
    <div class="loading">Loading notifications...</div>
  {:else if notifications.length === 0}
    <div class="empty-state">
      <p>No notifications</p>
    </div>
  {:else}
    <div class="notifications-list">
      {#each notifications as notif (notif.id)}
        <div 
          class="notification-item"
          class:unread={!notif.isRead}
          on:click={() => toggleRead(notif.id, notif.isRead)}
        >
          <!-- SQL field: Notifications.Type (enum: viewing_request, message, favorite, status_change) -->
          <span class="type-badge badge-{notif.type}">
            {getNotificationTypeLabel(notif.type)}
          </span>
          
          <!-- SQL field: Notifications.Title -->
          <h3>{notif.title}</h3>
          
          <!-- SQL field: Notifications.Message -->
          <p>{notif.message}</p>
          
          <!-- SQL field: Notifications.CreatedAt -->
          <p class="timestamp">{formatDate(notif.createdAt)}</p>
          
          <!-- SQL field: Notifications.IsRead (visual indicator) -->
          {#if !notif.isRead}
            <span class="unread-indicator">●</span>
          {/if}
        </div>
      {/each}
    </div>
  {/if}
</section>

<script>
  let notifications = [];
  let isLoading = false;
  
  $: unreadCount = notifications.filter(n => !n.isRead).length;
  
  onMount(async () => {
    await loadNotifications();
  });
  
  async function loadNotifications() {
    isLoading = true;
    const token = localStorage.getItem('token');
    
    try {
      // GET /api/notifications?filter=all
      const response = await fetch('/api/notifications?filter=all', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      
      // Response body: { notifications: [ { id, type, title, message, isRead, createdAt } ] }
      const data = await response.json();
      notifications = data.notifications || [];
    } catch (error) {
      console.error('Error loading notifications:', error);
    } finally {
      isLoading = false;
    }
  }
  
  async function toggleRead(notifId, currentRead) {
    const token = localStorage.getItem('token');
    
    try {
      if (!currentRead) {
        // POST /api/notifications/:id/read
        const response = await fetch(`/api/notifications/${notifId}/read`, {
          method: 'POST',
          headers: { 'Authorization': `Bearer ${token}` }
        });
        
        if (response.ok) {
          const notif = notifications.find(n => n.id === notifId);
          if (notif) notif.isRead = true;
          notifications = notifications; // trigger reactivity
        }
      }
    } catch (error) {
      console.error('Error marking notification as read:', error);
    }
  }
  
  async function markAllAsRead() {
    const token = localStorage.getItem('token');
    
    try {
      // POST /api/notifications/read-all
      const response = await fetch('/api/notifications/read-all', {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      
      if (response.ok) {
        notifications.forEach(n => n.isRead = true);
        notifications = notifications; // trigger reactivity
      }
    } catch (error) {
      console.error('Error marking all as read:', error);
    }
  }
  
  function getNotificationTypeLabel(type) {
    const labels = {
      'viewing_request': '📅 Viewing Request',
      'message': '💬 Message',
      'favorite': '❤️ Favorite',
      'status_change': '✓ Status Update'
    };
    return labels[type] || type;
  }
  
  function formatDate(dateString) {
    const date = new Date(dateString);
    const now = new Date();
    const diffMs = now - date;
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMs / 3600000);
    const diffDays = Math.floor(diffMs / 86400000);
    
    if (diffMins < 1) return 'Just now';
    if (diffMins < 60) return `${diffMins}m ago`;
    if (diffHours < 24) return `${diffHours}h ago`;
    if (diffDays < 7) return `${diffDays}d ago`;
    
    return date.toLocaleDateString('de-DE');
  }
</script>

</body>
</html>
```

### Data Flow Diagram

```
User navigates to /notifications or views NotificationBell component
  ↓
On mount, calls GET /api/notifications?filter=all (protected with JWT)
  ↓
Backend queries:
  SELECT * FROM Notifications
  WHERE UserId = ? (from JWT)
  ORDER BY CreatedAt DESC
  ↓
Response: { notifications: [ { id, type, title, message, isRead, createdAt } ] }
  ↓
Frontend displays list with unread indicators
  ↓
User clicks notification → POST /api/notifications/:id/read
  ↓
Backend updates:
  UPDATE Notifications SET IsRead = 1 WHERE Id = ?
  ↓
Frontend marks as read visually
  ↓
User clicks "Mark all as read" → POST /api/notifications/read-all
  ↓
Backend updates all unread notifications for user
```

---

## Summary: SQL-to-Frontend Mapping Table

| Svelte Route | SQL Tables | Endpoints | Key Fields | Frontend Elements |
|---|---|---|---|---|
| `/+page.svelte` | `Apartments` | `GET /api/apartments?...` | `Title, City, MonthlyRentEUR, Rooms, Furnished, Images` | Search form, featured listing cards |
| `/auth/login` | `Users` | `POST /api/auth/login` | `Email, PasswordHash, Role` | Email input, password input, role-based redirect |
| `/auth/register` | `Users` | `POST /api/auth/register` | `FirstName, LastName, Email, Phone, PasswordHash, Role` | Multi-field registration form |
| `/apartments` | `Apartments` | `GET /api/apartments?...` | `Id, Title, Address, City, MonthlyRentEUR, Rooms, Furnished, PetsAllowed, Images` | Filtered listing grid with pagination |
| `/apartments/[id]` | `Apartments`, `Users` | `GET /api/apartments/:id`, `POST /api/favorites`, `DELETE /api/favorites/:id` | All `Apartments` fields, `User.FirstName, LastName, Email`, `Favorites.UserId, ApartmentId` | Full detail view, amenity chips, landlord card, favorite button |
| `/booking` | `Apartments`, `ViewingRequests` | `GET /api/apartments/:id`, `POST /api/viewing-requests` | `ViewingDate, Notes, Status` | Datetime picker, notes textarea, submit form |
| `/applicant` | `Users`, `ApplicantProfiles` | `GET /api/applicant/profile`, `PUT /api/applicant/profile` | `FirstName, LastName, EmploymentStatus, MonthlyIncome, Occupation, PreferredCities, DesiredRooms, MoveInDate, Preferences` | Multi-section form with employment, preferences |
| `/booking-requests` | `ViewingRequests`, `Apartments` | `GET /api/viewing-requests` | `Id, ApartmentTitle, ViewingDate, Status, Notes, VideoUrl, ReportText` | Request cards with status badges, video links |
| `/favorites` | `Favorites`, `Apartments` | `GET /api/favorites`, `DELETE /api/favorites/:id` | All `Apartments` fields | Grid of saved apartment cards with remove button |
| `/messages` | `Messages`, `Users` | `GET /api/messages/conversations`, `GET /api/messages/:userId`, `POST /api/messages` | `SenderId, RecipientId, Content, IsRead, CreatedAt` | Conversation sidebar, message thread, input form |
| `/notifications` | `Notifications` | `GET /api/notifications`, `POST /api/notifications/:id/read`, `POST /api/notifications/read-all` | `Type, Title, Message, IsRead, CreatedAt` | Notification list, type badges, mark as read |

---

**Document Complete**: All 11 core pages mapped to MSSQL tables and API endpoints.

Use this as a reference when building Svelte components with Copilot prompts. Each page shows exact field names from your schema and the data flow from database → API → frontend.
