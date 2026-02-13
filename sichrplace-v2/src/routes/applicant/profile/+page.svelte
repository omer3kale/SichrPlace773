<script lang="ts">
  import { goto } from '$app/navigation';
  import { onMount } from 'svelte';

  // ============================================
  // Auth Check
  // ============================================

  let isAuthenticated = false;
  let authChecked = false;

  onMount(async () => {
    const res = await fetch('http://localhost:4000/api/applicant/profile', {
      credentials: 'include',
    });

    if (res.status === 401) {
      await goto('/auth/login');
      return;
    }

    isAuthenticated = true;
    authChecked = true;

    if (res.ok) {
      const data = await res.json();
      loadProfileData(data.profile);
    }
  });

  // ============================================
  // Form State
  // ============================================

  let gender = '';
  let age = '';
  let occupation = '';
  let employmentStatus = '';
  let educationLevel = '';
  let lifestyleTags: string[] = [];
  let habitsText = '';
  let personalityText = '';
  let speaksLanguages = '';
  let preferredGenderOfFlatmates = 'any';
  let budgetMinEur = '';
  let budgetMaxEur = '';

  // UI State
  let isLoading = false;
  let isSaving = false;
  let successMessage = '';
  let errorMessage = '';
  let validationErrors: Record<string, string> = {};

  const LIFESTYLE_OPTIONS = [
    { value: 'quiet', label: 'Quiet' },
    { value: 'social', label: 'Social' },
    { value: 'early_bird', label: 'Early bird' },
    { value: 'night_owl', label: 'Night owl' },
    { value: 'tidy', label: 'Tidy' },
    { value: 'smoker', label: 'Smoker' },
    { value: 'non_smoker', label: 'Non-smoker' },
  ];

  // ============================================
  // Progress Indicator
  // ============================================

  function calculateCompletion(): number {
    const totalFields = 14;
    let completedFields = 0;

    if (gender) completedFields++;
    if (age) completedFields++;
    if (occupation) completedFields++;
    if (employmentStatus) completedFields++;
    if (educationLevel) completedFields++;
    if (lifestyleTags.length > 0) completedFields++;
    if (habitsText.trim()) completedFields++;
    if (personalityText.trim()) completedFields++;
    if (speaksLanguages.trim()) completedFields++;
    if (preferredGenderOfFlatmates !== 'any') completedFields++;
    if (budgetMinEur) completedFields++;
    if (budgetMaxEur) completedFields++;

    return Math.round((completedFields / totalFields) * 100);
  }

  // ============================================
  // Load Profile Data
  // ============================================

  function loadProfileData(profile: any) {
    gender = profile.gender || '';
    age = profile.age ? String(profile.age) : '';
    occupation = profile.occupation || '';
    employmentStatus = profile.employment_status || '';
    educationLevel = profile.education_level || '';
    lifestyleTags = profile.lifestyle_tags
      ? profile.lifestyle_tags.split(',').map((t: string) => t.trim())
      : [];
    habitsText = profile.habits_text || '';
    personalityText = profile.personality_text || '';
    speaksLanguages = profile.speaks_languages || '';
    preferredGenderOfFlatmates = profile.preferred_gender_of_flatmates || 'any';
    budgetMinEur = profile.budget_min_eur ? String(profile.budget_min_eur) : '';
    budgetMaxEur = profile.budget_max_eur ? String(profile.budget_max_eur) : '';
  }

  // ============================================
  // Validation
  // ============================================

  function validateForm(): boolean {
    validationErrors = {};
    let isValid = true;

    if (age && (Number.isNaN(Number(age)) || Number(age) < 16 || Number(age) > 100)) {
      validationErrors.age = 'Age must be between 16 and 100';
      isValid = false;
    }

    if (habitsText.length > 1000) {
      validationErrors.habitsText = 'Habits must not exceed 1000 characters';
      isValid = false;
    }

    if (personalityText.length > 1000) {
      validationErrors.personalityText = 'Personality must not exceed 1000 characters';
      isValid = false;
    }

    const minBudget = budgetMinEur ? Number(budgetMinEur) : null;
    const maxBudget = budgetMaxEur ? Number(budgetMaxEur) : null;

    if (minBudget !== null && (Number.isNaN(minBudget) || minBudget < 0 || minBudget > 10000)) {
      validationErrors.budgetMinEur = 'Min budget must be between 0 and 10000';
      isValid = false;
    }

    if (maxBudget !== null && (Number.isNaN(maxBudget) || maxBudget < 0 || maxBudget > 10000)) {
      validationErrors.budgetMaxEur = 'Max budget must be between 0 and 10000';
      isValid = false;
    }

    if (minBudget !== null && maxBudget !== null && minBudget > maxBudget) {
      validationErrors.budget = 'Min budget must be less than or equal to max budget';
      isValid = false;
    }

    return isValid;
  }

  // ============================================
  // Save Profile
  // ============================================

  async function saveProfile() {
    if (!validateForm()) {
      errorMessage = 'Please fix validation errors below';
      successMessage = '';
      return;
    }

    isSaving = true;
    successMessage = '';
    errorMessage = '';

    try {
      const payload = {
        gender: gender || null,
        age: age ? Number(age) : null,
        occupation: occupation || null,
        employment_status: employmentStatus || null,
        education_level: educationLevel || null,
        lifestyle_tags: lifestyleTags.length > 0 ? lifestyleTags : null,
        habits_text: habitsText || null,
        personality_text: personalityText || null,
        speaks_languages: speaksLanguages || null,
        preferred_gender_of_flatmates: preferredGenderOfFlatmates || null,
        budget_min_eur: budgetMinEur ? Number(budgetMinEur) : null,
        budget_max_eur: budgetMaxEur ? Number(budgetMaxEur) : null,
      };

      const res = await fetch('http://localhost:4000/api/applicant/profile', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify(payload),
      });

      if (!res.ok) {
        const errorData = await res.json();
        throw new Error(errorData.details || 'Failed to save profile');
      }

      const data = await res.json();
      successMessage = data.message || 'Profile saved successfully';
      errorMessage = '';
    } catch (err) {
      errorMessage = err instanceof Error ? err.message : 'An error occurred';
      successMessage = '';
    } finally {
      isSaving = false;
    }
  }

  // ============================================
  // UI Helpers
  // ============================================

  function toggleLifestyleTag(tag: string) {
    if (lifestyleTags.includes(tag)) {
      lifestyleTags = lifestyleTags.filter(t => t !== tag);
    } else {
      lifestyleTags = [...lifestyleTags, tag];
    }
  }

  function getCharCount(text: string): { current: number; max: number } {
    return { current: text.length, max: 1000 };
  }
</script>

<svelte:head>
  <title>Applicant Profile – SichrPlace</title>
</svelte:head>

{#if !authChecked}
  <div class="loading-container">
    <p>Loading...</p>
  </div>
{:else if !isAuthenticated}
  <div class="error-container">
    <p>Redirecting to login...</p>
  </div>
{:else}
  <main class="profile-page">
    <div class="profile-container">
      <div class="profile-header">
        <h1>Your Applicant Profile</h1>
        <p class="subtitle">Help landlords get to know you better. This information will be visible to property owners.</p>
      </div>

      <!-- Progress Indicator -->
      <div class="progress-section">
        <div class="progress-header">
          <span class="progress-label">Profile completion</span>
          <span class="progress-percentage">{calculateCompletion()}%</span>
        </div>
        <div class="progress-bar">
          <div class="progress-fill" style="width: {calculateCompletion()}%"></div>
        </div>
      </div>

      <!-- Messages -->
      {#if successMessage}
        <div class="alert alert-success">
          <strong>Success</strong>
          <p>{successMessage}</p>
        </div>
      {/if}

      {#if errorMessage}
        <div class="alert alert-error">
          <strong>Error</strong>
          <p>{errorMessage}</p>
        </div>
      {/if}

      <form on:submit|preventDefault={saveProfile}>
        <!-- Basic Info Section -->
        <section class="form-section">
          <h2 class="section-title">Basic Information</h2>

          <div class="form-row">
            <div class="form-group">
              <label for="gender">
                <span class="label-text">Gender</span>
              </label>
              <select id="gender" bind:value={gender}>
                <option value="">Not specified</option>
                <option value="male">Male</option>
                <option value="female">Female</option>
                <option value="non_binary">Non-binary</option>
                <option value="prefer_not_to_say">Prefer not to say</option>
              </select>
            </div>

            <div class="form-group">
              <label for="age">
                <span class="label-text">Age</span>
              </label>
              <input
                id="age"
                type="number"
                min="16"
                max="100"
                bind:value={age}
                placeholder="18"
              />
              {#if validationErrors.age}
                <div class="error-text">{validationErrors.age}</div>
              {/if}
            </div>
          </div>

          <div class="form-row">
            <div class="form-group">
              <label for="occupation">
                <span class="label-text">Occupation</span>
              </label>
              <input
                id="occupation"
                type="text"
                bind:value={occupation}
                placeholder="e.g. Student, Software Engineer"
              />
            </div>

            <div class="form-group">
              <label for="employment-status">
                <span class="label-text">Employment Status</span>
              </label>
              <select id="employment-status" bind:value={employmentStatus}>
                <option value="">Not specified</option>
                <option value="student">Student</option>
                <option value="working">Working</option>
                <option value="self_employed">Self-employed</option>
                <option value="unemployed">Unemployed</option>
                <option value="retired">Retired</option>
              </select>
            </div>
          </div>

          <div class="form-group">
            <label for="education">
              <span class="label-text">Education Level</span>
            </label>
            <input
              id="education"
              type="text"
              bind:value={educationLevel}
              placeholder="e.g. Bachelor's degree"
            />
          </div>
        </section>

        <!-- Lifestyle & Habits Section -->
        <section class="form-section">
          <h2 class="section-title">Lifestyle & Habits</h2>

          <div class="form-group">
            <label class="label-text">Lifestyle tags (select all that apply)</label>
            <div class="checkbox-group">
              {#each LIFESTYLE_OPTIONS as option}
                <label class="checkbox-label">
                  <input
                    type="checkbox"
                    checked={lifestyleTags.includes(option.value)}
                    on:change={() => toggleLifestyleTag(option.value)}
                  />
                  <span>{option.label}</span>
                </label>
              {/each}
            </div>
          </div>

          <div class="form-group">
            <label for="habits">
              <span class="label-text">Describe your daily routine and habits (3-5 sentences)</span>
            </label>
            <textarea
              id="habits"
              bind:value={habitsText}
              placeholder="E.g. I wake up at 7am, work from 9-5, enjoy cooking in the evenings..."
              rows="4"
            ></textarea>
            <div class="char-count">
              {getCharCount(habitsText).current} / {getCharCount(habitsText).max} characters
            </div>
            {#if validationErrors.habitsText}
              <div class="error-text">{validationErrors.habitsText}</div>
            {/if}
          </div>

          <div class="form-group">
            <label for="personality">
              <span class="label-text">Tell us about yourself (3-5 sentences)</span>
            </label>
            <textarea
              id="personality"
              bind:value={personalityText}
              placeholder="E.g. I'm friendly and quiet, enjoy having conversations but also respect privacy..."
              rows="4"
            ></textarea>
            <div class="char-count">
              {getCharCount(personalityText).current} / {getCharCount(personalityText).max} characters
            </div>
            {#if validationErrors.personalityText}
              <div class="error-text">{validationErrors.personalityText}</div>
            {/if}
          </div>
        </section>

        <!-- Languages & Preferences Section -->
        <section class="form-section">
          <h2 class="section-title">Languages & Preferences</h2>

          <div class="form-row">
            <div class="form-group">
              <label for="languages">
                <span class="label-text">Languages spoken (comma-separated, e.g. de, en, tr)</span>
              </label>
              <input
                id="languages"
                type="text"
                bind:value={speaksLanguages}
                placeholder="de, en"
              />
            </div>

            <div class="form-group">
              <label for="flatmate-pref">
                <span class="label-text">Preferred gender of flatmates</span>
              </label>
              <select id="flatmate-pref" bind:value={preferredGenderOfFlatmates}>
                <option value="any">Any</option>
                <option value="female_only">Female only</option>
                <option value="male_only">Male only</option>
                <option value="mixed">Mixed</option>
              </select>
            </div>
          </div>
        </section>

        <!-- Budget Section -->
        <section class="form-section">
          <h2 class="section-title">Budget</h2>

          <p class="section-description">
            Specify your monthly budget range for rent (Kaltmiete, not including utilities).
          </p>

          <div class="form-row">
            <div class="form-group">
              <label for="budget-min">
                <span class="label-text">Min budget (€ / month)</span>
              </label>
              <input
                id="budget-min"
                type="number"
                min="0"
                max="10000"
                bind:value={budgetMinEur}
                placeholder="300"
              />
              {#if validationErrors.budgetMinEur}
                <div class="error-text">{validationErrors.budgetMinEur}</div>
              {/if}
            </div>

            <div class="form-group">
              <label for="budget-max">
                <span class="label-text">Max budget (€ / month)</span>
              </label>
              <input
                id="budget-max"
                type="number"
                min="0"
                max="10000"
                bind:value={budgetMaxEur}
                placeholder="800"
              />
              {#if validationErrors.budgetMaxEur}
                <div class="error-text">{validationErrors.budgetMaxEur}</div>
              {/if}
            </div>
          </div>

          {#if validationErrors.budget}
            <div class="error-text">{validationErrors.budget}</div>
          {/if}
        </section>

        <!-- Submit Button -->
        <div class="form-actions">
          <button
            type="submit"
            class="btn-primary"
            disabled={isSaving}
          >
            {isSaving ? 'Saving...' : 'Save Profile'}
          </button>
        </div>
      </form>
    </div>
  </main>
{/if}

<style>
  .loading-container,
  .error-container {
    display: flex;
    justify-content: center;
    align-items: center;
    min-height: 100vh;
    background: #f9fafb;
    color: #6b7280;
    font-size: 1.125rem;
  }

  .profile-page {
    background: #f9fafb;
    min-height: 100vh;
    padding: 2rem 1rem;
  }

  .profile-container {
    max-width: 700px;
    margin: 0 auto;
    background: white;
    border-radius: 8px;
    box-shadow: 0 1px 3px rgba(0, 0, 0, 0.1);
    padding: 2rem;
  }

  .profile-header {
    margin-bottom: 2rem;
  }

  .profile-header h1 {
    font-size: 1.875rem;
    font-weight: 700;
    color: #1f2937;
    margin: 0 0 0.5rem 0;
  }

  .subtitle {
    font-size: 0.9375rem;
    color: #6b7280;
    margin: 0;
  }

  /* Progress Section */
  .progress-section {
    margin-bottom: 2rem;
  }

  .progress-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-bottom: 0.5rem;
  }

  .progress-label {
    font-size: 0.875rem;
    font-weight: 600;
    color: #374151;
    text-transform: uppercase;
    letter-spacing: 0.025em;
  }

  .progress-percentage {
    font-size: 1rem;
    font-weight: 700;
    color: #2563eb;
  }

  .progress-bar {
    background: #e5e7eb;
    height: 8px;
    border-radius: 4px;
    overflow: hidden;
  }

  .progress-fill {
    background: linear-gradient(90deg, #2563eb, #1d4ed8);
    height: 100%;
    transition: width 0.3s ease;
    border-radius: 4px;
  }

  /* Alerts */
  .alert {
    padding: 1rem;
    border-radius: 6px;
    margin-bottom: 1.5rem;
    font-size: 0.9375rem;
  }

  .alert strong {
    display: block;
    font-weight: 600;
    margin-bottom: 0.25rem;
  }

  .alert p {
    margin: 0;
  }

  .alert-success {
    background: #f0fdf4;
    border: 1px solid #86efac;
    color: #166534;
  }

  .alert-error {
    background: #fef2f2;
    border: 1px solid #fecaca;
    color: #991b1b;
  }

  /* Form Sections */
  .form-section {
    display: flex;
    flex-direction: column;
    gap: 1.5rem;
    margin-bottom: 2rem;
    padding-bottom: 2rem;
    border-bottom: 1px solid #e5e7eb;
  }

  .form-section:last-of-type {
    border-bottom: none;
  }

  .section-title {
    font-size: 1.25rem;
    font-weight: 600;
    color: #1f2937;
    margin: 0;
  }

  .section-description {
    font-size: 0.875rem;
    color: #6b7280;
    margin: 0;
  }

  /* Form Groups */
  .form-row {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 1rem;
  }

  .form-group {
    display: flex;
    flex-direction: column;
    gap: 0.375rem;
  }

  .label-text {
    font-size: 0.875rem;
    font-weight: 600;
    color: #374151;
  }

  label {
    display: flex;
    flex-direction: column;
    gap: 0.375rem;
  }

  input[type='text'],
  input[type='number'],
  input[type='email'],
  select,
  textarea {
    padding: 0.625rem 0.75rem;
    border: 1px solid #d1d5db;
    border-radius: 6px;
    font-size: 0.9375rem;
    font-family: inherit;
    background-color: white;
    color: #1f2937;
    transition: border-color 0.2s ease, box-shadow 0.2s ease;
  }

  input[type='text']:focus,
  input[type='number']:focus,
  input[type='email']:focus,
  select:focus,
  textarea:focus {
    outline: none;
    border-color: #2563eb;
    box-shadow: 0 0 0 3px rgba(37, 99, 235, 0.1);
  }

  textarea {
    resize: vertical;
    min-height: 100px;
  }

  select {
    appearance: none;
    background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' fill='none' viewBox='0 0 20 20'%3E%3Cpath stroke='%236B7280' stroke-linecap='round' stroke-linejoin='round' stroke-width='1.5' d='M6 8l4 4 4-4'/%3E%3C/svg%3E");
    background-position: right 0.75rem center;
    background-repeat: no-repeat;
    background-size: 1.25rem 1.25rem;
    padding-right: 2.5rem;
    cursor: pointer;
  }

  /* Checkboxes */
  .checkbox-group {
    display: flex;
    flex-direction: column;
    gap: 0.625rem;
    margin-top: 0.5rem;
  }

  .checkbox-label {
    display: flex;
    align-items: center;
    gap: 0.5rem;
    cursor: pointer;
    font-size: 0.9375rem;
  }

  .checkbox-label input[type='checkbox'] {
    width: 1rem;
    height: 1rem;
    cursor: pointer;
    accent-color: #2563eb;
    margin: 0;
  }

  /* Character Count */
  .char-count {
    font-size: 0.75rem;
    color: #9ca3af;
    margin-top: 0.25rem;
  }

  /* Error Text */
  .error-text {
    font-size: 0.8125rem;
    color: #dc2626;
    font-weight: 500;
    margin-top: 0.25rem;
  }

  /* Form Actions */
  .form-actions {
    display: flex;
    gap: 1rem;
    margin-top: 2rem;
    padding-top: 1.5rem;
    border-top: 1px solid #e5e7eb;
  }

  .btn-primary {
    flex: 1;
    padding: 0.75rem 1.5rem;
    background-color: #2563eb;
    color: white;
    border: none;
    border-radius: 6px;
    font-size: 0.9375rem;
    font-weight: 600;
    cursor: pointer;
    transition: all 0.2s ease;
  }

  .btn-primary:hover:not(:disabled) {
    background-color: #1d4ed8;
    box-shadow: 0 2px 8px rgba(37, 99, 235, 0.3);
  }

  .btn-primary:disabled {
    background-color: #9ca3af;
    cursor: not-allowed;
  }

  /* Responsive */
  @media (max-width: 768px) {
    .profile-container {
      padding: 1.5rem;
    }

    .profile-header h1 {
      font-size: 1.5rem;
    }

    .form-row {
      grid-template-columns: 1fr;
    }

    .form-actions {
      flex-direction: column;
    }

    .btn-primary {
      width: 100%;
    }
  }

  @media (max-width: 480px) {
    .profile-page {
      padding: 1rem;
    }

    .profile-container {
      padding: 1rem;
    }

    .profile-header h1 {
      font-size: 1.25rem;
    }

    .section-title {
      font-size: 1.0625rem;
    }

    .checkbox-group {
      gap: 0.5rem;
    }

    input[type='text'],
    input[type='number'],
    input[type='email'],
    select,
    textarea {
      font-size: 16px;
    }
  }
</style>
