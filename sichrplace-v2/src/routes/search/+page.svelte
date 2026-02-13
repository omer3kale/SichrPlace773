<script lang="ts">
  import { onMount } from 'svelte';

  // ============================================
  // Filter State
  // ============================================

  // basic filters
  let city = 'Aachen';

  // time filters
  let moveIn = '';
  let moveOut = '';
  let earliestMoveIn = '';
  let flexibleTimeslot = false;

  // price
  let minPrice = '';
  let maxPrice = '';

  // property type
  let propertyType = '';

  // rooms & beds
  let rooms = '';
  let singleBeds = '';
  let doubleBeds = '';

  // furnished
  let furnishedOnly = false;

  // advanced filters
  let amenities: string[] = [];
  let excludeExchange = false;
  let excludeShortTerm = false;
  let petsAllowed = false;

  // UI state
  let showAdvancedFilters = false;

  // results state
  let apartments: Array<{
    id: number;
    title: string;
    addressLine: string;
    city: string;
    monthlyRentEUR: number;
    rooms: number | null;
  }> = [];

  let loading = false;
  let error: string | null = null;
  let softFallback = false;

  // recommendations state
  let recommendedApartments: Array<{
    id: number;
    title: string;
    addressLine: string;
    city: string;
    monthlyRentEUR: number;
    rooms: number | null;
    score: number;
  }> = [];
  let loadingRecommendations = false;
  let recommendationsError: string | null = null;
  let profileIncompleteForRecommendations = false;

  // ============================================
  // Reset Filters
  // ============================================

  function resetFilters() {
    city = 'Aachen';
    moveIn = '';
    moveOut = '';
    earliestMoveIn = '';
    flexibleTimeslot = false;
    minPrice = '';
    maxPrice = '';
    propertyType = '';
    rooms = '';
    singleBeds = '';
    doubleBeds = '';
    furnishedOnly = false;
    amenities = [];
    excludeExchange = false;
    excludeShortTerm = false;
    petsAllowed = false;
    showAdvancedFilters = false;
    apartments = [];
    error = null;
  }

  // ============================================
  // Search
  // ============================================

  async function search() {
    loading = true;
    error = null;
    softFallback = false;

    try {
      const params = new URLSearchParams();

      // basic filters
      if (city) params.set('city', city);

      // time
      if (moveIn) params.set('mvid', moveIn);
      if (moveOut) params.set('mvod', moveOut);
      if (earliestMoveIn) params.set('emvid', earliestMoveIn);
      if (flexibleTimeslot) params.set('flex', 'true');

      // price
      if (minPrice) params.set('pmin', minPrice);
      if (maxPrice) params.set('pmax', maxPrice);

      // property type
      if (propertyType) params.set('pt', propertyType);

      // rooms & beds
      if (rooms) params.set('r', rooms);
      if (singleBeds) params.set('sb', singleBeds);
      if (doubleBeds) params.set('db', doubleBeds);

      // furnished
      if (furnishedOnly) params.set('fur', 'true');

      // advanced filters
      if (amenities.length > 0) {
        params.set('am', amenities.join(','));
      }
      if (excludeExchange) params.set('ex', 'true');
      if (excludeShortTerm) params.set('st', 'true');
      if (petsAllowed) params.set('pet', 'true');

      const res = await fetch(
        `http://localhost:4000/api/apartments?${params.toString()}`
      );

      if (!res.ok) {
        throw new Error(`API error ${res.status}`);
      }

      const data = await res.json();

      const rawApartments = Array.isArray(data) ? data : data.results ?? [];

      apartments = rawApartments.map((a: any) => ({
        id: a.id,
        title: a.title,
        addressLine: a.addressLine,
        city: a.city,
        monthlyRentEUR: a.monthlyRentEUR,
        rooms: a.rooms ?? null
      }));

      softFallback = !Array.isArray(data) && !!data.soft;
    } catch (e) {
      console.error(e);
      error = 'Something went wrong while searching. Please try again.';
    } finally {
      loading = false;
    }
  }

  // ============================================
  // Load Recommendations
  // ============================================

  async function loadRecommendations() {
    loadingRecommendations = true;
    recommendationsError = null;
    profileIncompleteForRecommendations = false;

    try {
      const res = await fetch('http://localhost:4000/api/matching/recommendations?limit=6', {
        credentials: 'include',
      });

      if (res.status === 401) {
        return;
      }

      if (res.status === 400) {
        const data = await res.json();
        if (data.error === 'Profile incomplete') {
          profileIncompleteForRecommendations = true;
          return;
        }
        throw new Error(data.details || 'Bad request');
      }

      if (!res.ok) {
        throw new Error(`API error ${res.status}`);
      }

      const data = await res.json();
      const rawRecommendations = data.results ?? [];

      recommendedApartments = rawRecommendations.map((item: any) => ({
        id: item.apartment.id,
        title: item.apartment.title,
        addressLine: item.apartment.addressLine,
        city: item.apartment.city,
        monthlyRentEUR: item.apartment.monthlyRentEUR,
        rooms: item.apartment.rooms ?? null,
        score: item.score,
      }));
    } catch (e) {
      console.error('Failed to load recommendations:', e);
      recommendationsError = 'Could not load recommendations.';
    } finally {
      loadingRecommendations = false;
    }
  }

  onMount(() => {
    search();
    loadRecommendations();
  });
</script>

<svelte:head>
  <title>Search apartments – SichrPlace</title>
</svelte:head>

<main class="search-container">
  <aside class="filters-panel">
    <h1>Find your apartment</h1>

    <!-- Basic Filters -->
    <section class="filter-section">
      <div class="filter-group">
        <label for="city-input">
          <span class="label-text">City / area</span>
          <input
            id="city-input"
            type="text"
            bind:value={city}
            placeholder="e.g. Aachen, Burtscheid"
          />
        </label>
      </div>

      <fieldset>
        <legend>Time</legend>
        <div class="form-row">
          <label>
            <span class="label-text">Move-in</span>
            <input type="date" bind:value={moveIn} />
          </label>
          <label>
            <span class="label-text">Move-out</span>
            <input type="date" bind:value={moveOut} />
          </label>
        </div>
        <div class="form-row">
          <label>
            <span class="label-text">Earliest move-in</span>
            <input type="date" bind:value={earliestMoveIn} />
          </label>
          <label class="checkbox-label">
            <input type="checkbox" bind:checked={flexibleTimeslot} />
            <span>Flexible timeslot</span>
          </label>
        </div>
      </fieldset>

      <fieldset>
        <legend>Price (€ / month)</legend>
        <div class="form-row">
          <label>
            <span class="label-text">Min</span>
            <input type="number" min="0" bind:value={minPrice} placeholder="0" />
          </label>
          <label>
            <span class="label-text">Max</span>
            <input type="number" min="0" bind:value={maxPrice} placeholder="3000" />
          </label>
        </div>
      </fieldset>

      <fieldset>
        <legend>Property type</legend>
        <select bind:value={propertyType}>
          <option value="">Any</option>
          <option value="shared-room">Shared room</option>
          <option value="private-room">Private room</option>
          <option value="studio">Studio</option>
          <option value="apartment">Apartment</option>
        </select>
      </fieldset>

      <fieldset>
        <legend>Rooms & beds</legend>
        <div class="form-row">
          <label>
            <span class="label-text">Rooms (>=)</span>
            <input type="number" min="1" bind:value={rooms} placeholder="1" />
          </label>
          <label>
            <span class="label-text">Single beds (>=)</span>
            <input type="number" min="0" bind:value={singleBeds} placeholder="0" />
          </label>
        </div>
        <label style="display: block;">
          <span class="label-text">Double beds (>=)</span>
          <input type="number" min="0" bind:value={doubleBeds} placeholder="0" />
        </label>
      </fieldset>

      <label class="checkbox-label">
        <input type="checkbox" bind:checked={furnishedOnly} />
        <span>Furnished only</span>
      </label>
    </section>

    <!-- Advanced Filters (Collapsible) -->
    <section class="advanced-section">
      <button
        class="toggle-advanced"
        on:click={() => (showAdvancedFilters = !showAdvancedFilters)}
        aria-expanded={showAdvancedFilters}
        aria-controls="advanced-filters"
      >
        <span>Advanced filters</span>
        <span class="toggle-icon">{showAdvancedFilters ? '−' : '+'}</span>
      </button>

      {#if showAdvancedFilters}
        <div id="advanced-filters" class="advanced-content">
          <fieldset>
            <legend>Amenities</legend>
            <div class="checkbox-group">
              <label class="checkbox-label">
                <input type="checkbox" value="wm" bind:group={amenities} />
                <span>Washing machine</span>
              </label>
              <label class="checkbox-label">
                <input type="checkbox" value="dr" bind:group={amenities} />
                <span>Dryer</span>
              </label>
              <label class="checkbox-label">
                <input type="checkbox" value="dw" bind:group={amenities} />
                <span>Dishwasher</span>
              </label>
              <label class="checkbox-label">
                <input type="checkbox" value="tv" bind:group={amenities} />
                <span>TV</span>
              </label>
              <label class="checkbox-label">
                <input type="checkbox" value="lf" bind:group={amenities} />
                <span>Lift</span>
              </label>
              <label class="checkbox-label">
                <input type="checkbox" value="kt" bind:group={amenities} />
                <span>Kitchen</span>
              </label>
              <label class="checkbox-label">
                <input type="checkbox" value="ac" bind:group={amenities} />
                <span>Air conditioning</span>
              </label>
              <label class="checkbox-label">
                <input type="checkbox" value="wf" bind:group={amenities} />
                <span>Wi-Fi</span>
              </label>
              <label class="checkbox-label">
                <input type="checkbox" value="ht" bind:group={amenities} />
                <span>Heating</span>
              </label>
              <label class="checkbox-label">
                <input type="checkbox" value="pb" bind:group={amenities} />
                <span>Private bathroom</span>
              </label>
              <label class="checkbox-label">
                <input type="checkbox" value="wa" bind:group={amenities} />
                <span>Wheelchair accessible</span>
              </label>
            </div>
          </fieldset>

          <fieldset>
            <legend>More filters</legend>
            <div class="checkbox-group">
              <label class="checkbox-label">
                <input type="checkbox" bind:checked={excludeExchange} />
                <span>Exclude exchange offers</span>
              </label>
              <label class="checkbox-label">
                <input type="checkbox" bind:checked={petsAllowed} />
                <span>Pets allowed</span>
              </label>
              <label class="checkbox-label">
                <input type="checkbox" bind:checked={excludeShortTerm} />
                <span>Exclude short-term (≤ 14 days)</span>
              </label>
            </div>
          </fieldset>
        </div>
      {/if}
    </section>

    <!-- Action Buttons -->
    <div class="action-buttons">
      <button class="btn-secondary" on:click|preventDefault={resetFilters}>
        Reset filters
      </button>
      <button class="btn-primary" on:click|preventDefault={search} disabled={loading}>
        {loading ? 'Searching...' : 'Search'}
      </button>
    </div>
  </aside>

  <!-- Results Section -->
  <section class="results-panel">
    {#if loading}
      <div class="results-message">
        <p>Loading apartments...</p>
      </div>
    {:else if error}
      <div class="results-message error-state">
        <p class="error">{error}</p>
      </div>
    {:else if apartments.length === 0}
      <div class="results-message">
        <p>No apartments found. Try adjusting your filters.</p>
      </div>
    {:else}
      {#if softFallback}
        <div class="hint-banner">
          <p>
            No exact matches for your dates. Showing apartments within 14 days of your preferred move-in instead.
          </p>
        </div>
      {/if}

      <div class="results-grid">
        {#each apartments as apt (apt.id)}
          <article class="apartment-card">
            <div class="card-content">
              <h2 class="card-title">{apt.title}</h2>
              <p class="card-address">{apt.addressLine}, {apt.city}</p>
              <p class="card-details">
                {apt.monthlyRentEUR} € / month · {apt.rooms ?? '-'} room(s)
              </p>
              <a href={`/apartment/${apt.id}`} class="card-link">View details</a>
            </div>
          </article>
        {/each}
      </div>
    {/if}

    <!-- Recommendations Section -->
    {#if recommendedApartments.length > 0}
      <section class="recommendations">
        <h2>Recommended for you</h2>
        <p class="subtitle">Based on your profile and budget.</p>
        <div class="results-grid">
          {#each recommendedApartments as apt (apt.id)}
            <article class="apartment-card">
              <div class="card-content">
                <h3 class="card-title">{apt.title}</h3>
                <p class="card-address">{apt.addressLine}, {apt.city}</p>
                <p class="card-details">
                  {apt.monthlyRentEUR} € / month · {apt.rooms ?? '-'} room(s)
                </p>
                <p class="card-score">Match score: {apt.score.toFixed(2)}</p>
                <a href={`/apartment/${apt.id}`} class="card-link">View details</a>
              </div>
            </article>
          {/each}
        </div>
      </section>
    {/if}

    {#if profileIncompleteForRecommendations}
      <div class="recommendations-hint">
        <p>Complete your applicant profile to see personalized recommendations.</p>
      </div>
    {/if}

    {#if recommendationsError}
      <div class="recommendations-error">
        <p>{recommendationsError}</p>
      </div>
    {/if}
  </section>
</main>

<style>
  /* Layout */
  .search-container {
    display: grid;
    grid-template-columns: 1fr 3fr;
    gap: 2rem;
    padding: 2rem;
    max-width: 1400px;
    margin: 0 auto;
  }

  .filters-panel {
    background: #f9fafb;
    border: 1px solid #e5e7eb;
    border-radius: 8px;
    padding: 1.5rem;
    height: fit-content;
    position: sticky;
    top: 2rem;
  }

  .filters-panel h1 {
    font-size: 1.5rem;
    font-weight: 600;
    margin: 0 0 1.5rem 0;
    color: #1f2937;
  }

  .filter-section {
    display: flex;
    flex-direction: column;
    gap: 1.25rem;
    margin-bottom: 1.5rem;
    padding-bottom: 1.5rem;
    border-bottom: 1px solid #d1d5db;
  }

  .filter-group {
    display: flex;
    flex-direction: column;
  }

  .advanced-section {
    margin-bottom: 1.5rem;
  }

  .advanced-content {
    margin-top: 1rem;
    padding-top: 1rem;
    border-top: 1px solid #d1d5db;
    display: flex;
    flex-direction: column;
    gap: 1.25rem;
  }

  /* Form Elements */
  fieldset {
    border: none;
    padding: 0;
    margin: 0;
    display: flex;
    flex-direction: column;
    gap: 0.75rem;
  }

  legend {
    padding: 0;
    font-size: 0.875rem;
    font-weight: 600;
    color: #374151;
    text-transform: uppercase;
    letter-spacing: 0.025em;
    margin-bottom: 0.25rem;
  }

  label {
    display: flex;
    flex-direction: column;
    gap: 0.375rem;
    font-size: 0.9375rem;
  }

  .label-text {
    font-size: 0.875rem;
    font-weight: 500;
    color: #374151;
  }

  .checkbox-label {
    flex-direction: row;
    align-items: center;
    font-size: 0.9375rem;
    cursor: pointer;
  }

  .checkbox-label input {
    margin-right: 0.5rem;
    cursor: pointer;
  }

  .checkbox-group {
    display: flex;
    flex-direction: column;
    gap: 0.625rem;
  }

  .form-row {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 0.75rem;
  }

  input[type='text'],
  input[type='date'],
  input[type='number'],
  select {
    padding: 0.625rem 0.75rem;
    border: 1px solid #d1d5db;
    border-radius: 6px;
    font-size: 0.9375rem;
    font-family: inherit;
    background-color: white;
    color: #1f2937;
  }

  input[type='text']:focus,
  input[type='date']:focus,
  input[type='number']:focus,
  select:focus {
    outline: none;
    border-color: #2563eb;
    box-shadow: 0 0 0 3px rgba(37, 99, 235, 0.1);
  }

  input[type='checkbox'] {
    width: 1rem;
    height: 1rem;
    cursor: pointer;
    accent-color: #2563eb;
  }

  select {
    cursor: pointer;
    appearance: none;
    background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' fill='none' viewBox='0 0 20 20'%3E%3Cpath stroke='%236B7280' stroke-linecap='round' stroke-linejoin='round' stroke-width='1.5' d='M6 8l4 4 4-4'/%3E%3C/svg%3E");
    background-position: right 0.75rem center;
    background-repeat: no-repeat;
    background-size: 1.25rem 1.25rem;
    padding-right: 2.5rem;
  }

  /* Buttons */
  .toggle-advanced {
    width: 100%;
    display: flex;
    justify-content: space-between;
    align-items: center;
    background: white;
    border: 1px solid #d1d5db;
    border-radius: 6px;
    padding: 0.75rem 1rem;
    cursor: pointer;
    font-size: 0.9375rem;
    font-weight: 500;
    color: #1f2937;
    transition: all 0.2s ease;
  }

  .toggle-advanced:hover {
    background: #f3f4f6;
    border-color: #9ca3af;
  }

  .toggle-icon {
    font-size: 1.25rem;
    font-weight: 300;
  }

  .action-buttons {
    display: flex;
    gap: 0.75rem;
    margin-top: 1.5rem;
  }

  .btn-primary,
  .btn-secondary {
    flex: 1;
    padding: 0.75rem 1.5rem;
    border: none;
    border-radius: 6px;
    font-size: 0.9375rem;
    font-weight: 600;
    cursor: pointer;
    transition: all 0.2s ease;
  }

  .btn-primary {
    background-color: #2563eb;
    color: white;
  }

  .btn-primary:hover:not(:disabled) {
    background-color: #1d4ed8;
    box-shadow: 0 2px 8px rgba(37, 99, 235, 0.3);
  }

  .btn-primary:disabled {
    background-color: #9ca3af;
    cursor: not-allowed;
  }

  .btn-secondary {
    background-color: white;
    color: #1f2937;
    border: 1px solid #d1d5db;
  }

  .btn-secondary:hover {
    background-color: #f3f4f6;
    border-color: #9ca3af;
  }

  /* Results */
  .results-panel {
    display: flex;
    flex-direction: column;
    gap: 1.5rem;
  }

  .results-message {
    background: white;
    border: 1px solid #e5e7eb;
    border-radius: 8px;
    padding: 3rem 2rem;
    text-align: center;
    color: #6b7280;
  }

  .results-message.error-state {
    background-color: #fef2f2;
    border-color: #fecaca;
  }

  .error {
    color: #dc2626;
    font-weight: 500;
  }

  .hint-banner {
    background-color: #dbeafe;
    border: 1px solid #93c5fd;
    border-radius: 6px;
    padding: 1rem;
    color: #1e40af;
    font-size: 0.9375rem;
  }

  .results-grid {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(320px, 1fr));
    gap: 1.5rem;
  }

  .apartment-card {
    background: white;
    border: 1px solid #e5e7eb;
    border-radius: 8px;
    overflow: hidden;
    transition: all 0.3s ease;
  }

  .apartment-card:hover {
    box-shadow: 0 4px 12px rgba(0, 0, 0, 0.1);
    border-color: #2563eb;
  }

  .card-content {
    padding: 1.5rem;
    display: flex;
    flex-direction: column;
    gap: 0.75rem;
  }

  .card-title {
    font-size: 1.125rem;
    font-weight: 600;
    color: #1f2937;
    margin: 0;
  }

  .card-address {
    font-size: 0.9375rem;
    color: #6b7280;
    margin: 0;
  }

  .card-details {
    font-size: 0.9375rem;
    font-weight: 500;
    color: #374151;
    margin: 0;
  }

  .card-link {
    display: inline-block;
    margin-top: 0.5rem;
    color: #2563eb;
    text-decoration: none;
    font-weight: 500;
    font-size: 0.9375rem;
  }

  .card-link:hover {
    color: #1d4ed8;
    text-decoration: underline;
  }

  .card-score {
    font-size: 0.8125rem;
    color: #059669;
    font-weight: 600;
    margin: 0;
  }

  /* Recommendations Section */
  .recommendations {
    margin-top: 2rem;
    padding-top: 2rem;
    border-top: 2px solid #e5e7eb;
  }

  .recommendations h2 {
    font-size: 1.5rem;
    font-weight: 600;
    color: #1f2937;
    margin: 0 0 0.5rem 0;
  }

  .subtitle {
    font-size: 0.9375rem;
    color: #6b7280;
    margin: 0 0 1.5rem 0;
  }

  .recommendations-hint {
    background-color: #fef3c7;
    border: 1px solid #fcd34d;
    border-radius: 6px;
    padding: 1rem;
    color: #92400e;
    font-size: 0.9375rem;
    margin-top: 1rem;
  }

  .recommendations-hint p {
    margin: 0;
  }

  .recommendations-error {
    background-color: #fee2e2;
    border: 1px solid #fca5a5;
    border-radius: 6px;
    padding: 1rem;
    color: #991b1b;
    font-size: 0.9375rem;
    margin-top: 1rem;
  }

  .recommendations-error p {
    margin: 0;
  }

  /* Responsive Design */
  @media (max-width: 1024px) {
    .search-container {
      grid-template-columns: 1fr;
      gap: 1.5rem;
    }

    .filters-panel {
      position: relative;
      top: 0;
    }

    .results-grid {
      grid-template-columns: repeat(auto-fill, minmax(280px, 1fr));
    }
  }

  @media (max-width: 768px) {
    .search-container {
      padding: 1rem;
      gap: 1rem;
    }

    .filters-panel {
      padding: 1rem;
    }

    .filters-panel h1 {
      font-size: 1.25rem;
      margin-bottom: 1rem;
    }

    .filter-section {
      gap: 1rem;
      margin-bottom: 1rem;
      padding-bottom: 1rem;
    }

    .form-row {
      grid-template-columns: 1fr;
      gap: 0.5rem;
    }

    .action-buttons {
      gap: 0.5rem;
    }

    .btn-primary,
    .btn-secondary {
      padding: 0.625rem 1rem;
      font-size: 0.875rem;
    }

    .results-grid {
      grid-template-columns: 1fr;
    }
  }

  @media (max-width: 640px) {
    .search-container {
      padding: 0.75rem;
    }

    .filters-panel {
      padding: 1rem;
      border-radius: 6px;
    }

    .filters-panel h1 {
      font-size: 1.125rem;
      margin-bottom: 1rem;
    }

    fieldset,
    .filter-group {
      gap: 0.5rem;
    }

    legend {
      font-size: 0.8125rem;
    }

    label,
    .checkbox-label {
      font-size: 0.875rem;
    }

    input[type='text'],
    input[type='date'],
    input[type='number'],
    select {
      padding: 0.5rem 0.625rem;
      font-size: 0.875rem;
    }

    .toggle-advanced {
      padding: 0.625rem 0.875rem;
      font-size: 0.875rem;
    }
  }
</style>
