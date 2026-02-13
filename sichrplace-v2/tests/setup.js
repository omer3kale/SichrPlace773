/** tests/setup.js
 * Global test setup: database initialization, cleanup, and seed helpers
 * Runs before all tests via jest setupFilesAfterEnv
 */
/** @type {any} */
const bcrypt = require('bcrypt');
const { sql, getPool } = require('../backend/db.js');

const TEST_TIMEOUT = 30000;

/**
 * @typedef {{ email: string; username: string; password: string; role: string }} TestUserConfig
 */

/** @type {{ [key: string]: TestUserConfig }} */
const TEST_USERS = {
  tenant1: {
    email: 'tenant1@test.com',
    username: 'testtenantone',
    password: 'TestPassword123',
    role: 'tenant',
  },
  tenant2: {
    email: 'tenant2@test.com',
    username: 'testtenanttwo',
    password: 'TestPassword456',
    role: 'tenant',
  },
  landlord1: {
    email: 'landlord1@test.com',
    username: 'testlandlordone',
    password: 'TestPassword789',
    role: 'landlord',
  },
};

const TEST_APARTMENTS = [
  {
    title: 'Cozy Studio near Campus',
    addressLine: 'Mozartstrasse 15',
    city: 'Aachen',
    monthlyRentEUR: 450,
    moveInDate: new Date('2026-03-01'),
    moveOutDate: null,
    flexibleTimeslot: true,
    status: 'available',
    is_active: true,
  },
  {
    title: 'Shared Room with Kitchen',
    addressLine: 'Brandstrasse 42',
    city: 'Aachen',
    monthlyRentEUR: 350,
    moveInDate: new Date('2026-04-15'),
    moveOutDate: null,
    flexibleTimeslot: false,
    status: 'available',
    is_active: true,
  },
  {
    title: 'Private Room, Furnished',
    addressLine: 'Kerkradenerstrasse 8',
    city: 'Aachen',
    monthlyRentEUR: 550,
    moveInDate: new Date('2026-05-01'),
    moveOutDate: new Date('2026-08-31'),
    flexibleTimeslot: false,
    status: 'available',
    is_active: true,
  },
];

async function initializeTestDatabase() {
  try {
    const pool = await getPool();
    console.log('Test database initialized');
    return pool;
  } catch (/** @type {any} */ error) {
    console.error('Failed to initialize test database:', error.message);
    throw error;
  }
}

async function cleanupDatabase() {
  try {
    const pool = await getPool();

    await pool.request().query('DELETE FROM [ApplicantProfiles]');
    await pool.request().query('DELETE FROM [ViewingRequests]');
    await pool.request().query('DELETE FROM [Apartments]');
    await pool.request().query('DELETE FROM [Users]');

    console.log('Test database cleaned');
  } catch (/** @type {any} */ error) {
    console.error('Failed to cleanup test database:', error.message);
  }
}

/**
 * @param {string} userKey
 * @param {boolean} verified
 */
async function seedUser(userKey = 'tenant1', verified = false) {
  const pool = await getPool();
  const user = TEST_USERS[userKey];

  if (!user) {
    throw new Error(`Unknown test user key: ${userKey}`);
  }

  const hashedPassword = await bcrypt.hash(user.password, 10);

  const result = await pool
    .request()
    .input('email', sql.NVarChar(255), user.email)
    .input('username', sql.NVarChar(100), user.username)
    .input('password_hash', sql.NVarChar(255), hashedPassword)
    .input('email_verified', sql.Bit, verified ? 1 : 0)
    .input('role', sql.NVarChar(50), user.role)
    .query(
      `INSERT INTO [Users] (email, username, password_hash, email_verified, role)
       VALUES (@email, @username, @password_hash, @email_verified, @role);
       SELECT CAST(SCOPE_IDENTITY() as int) as id;`
    );

  const userId = result.recordset[0].id;
  return {
    id: userId,
    email: user.email,
    username: user.username,
    password: user.password,
    role: user.role,
  };
}

/**
 * @param {number} index
 */
async function seedApartment(index = 0) {
  const pool = await getPool();
  const apt = TEST_APARTMENTS[index];

  if (!apt) {
    throw new Error(`Apartment index out of range: ${index}`);
  }

  const result = await pool
    .request()
    .input('title', sql.NVarChar(255), apt.title)
    .input('addressLine', sql.NVarChar(255), apt.addressLine)
    .input('city', sql.NVarChar(100), apt.city)
    .input('monthlyRentEUR', sql.Decimal(10, 2), apt.monthlyRentEUR)
    .input('moveInDate', sql.DateTime2, apt.moveInDate)
    .input('moveOutDate', sql.DateTime2, apt.moveOutDate)
    .input('flexibleTimeslot', sql.Bit, apt.flexibleTimeslot ? 1 : 0)
    .input('status', sql.NVarChar(50), apt.status)
    .input('is_active', sql.Bit, apt.is_active ? 1 : 0)
    .query(
      `INSERT INTO [Apartments] (title, addressLine, city, monthlyRentEUR, moveInDate, moveOutDate, flexibleTimeslot, status, is_active)
       VALUES (@title, @addressLine, @city, @monthlyRentEUR, @moveInDate, @moveOutDate, @flexibleTimeslot, @status, @is_active);
       SELECT CAST(SCOPE_IDENTITY() as int) as id;`
    );

  const apartmentId = result.recordset[0].id;
  return {
    id: apartmentId,
    title: apt.title,
    addressLine: apt.addressLine,
    city: apt.city,
    monthlyRentEUR: apt.monthlyRentEUR,
    moveInDate: apt.moveInDate,
    flexibleTimeslot: apt.flexibleTimeslot,
  };
}

/**
 * @param {string} userId
 * @param {{ [key: string]: any }} profileData
 */
async function seedApartmentProfile(userId, profileData = {}) {
  const pool = await getPool();

  const defaults = {
    gender: null,
    age: null,
    occupation: null,
    employment_status: null,
    education_level: null,
    lifestyle_tags: null,
    habits_text: null,
    personality_text: null,
    speaks_languages: null,
    budget_min_eur: null,
    budget_max_eur: null,
    preferred_gender_of_flatmates: null,
  };

  const profile = { ...defaults, ...profileData };

  await pool
    .request()
    .input('user_id', sql.UniqueIdentifier, userId)
    .input('gender', sql.NVarChar(20), profile.gender)
    .input('age', sql.Int, profile.age)
    .input('occupation', sql.NVarChar(255), profile.occupation)
    .input('employment_status', sql.NVarChar(100), profile.employment_status)
    .input('education_level', sql.NVarChar(100), profile.education_level)
    .input('lifestyle_tags', sql.NVarChar(500), profile.lifestyle_tags)
    .input('habits_text', sql.NVarChar(1000), profile.habits_text)
    .input('personality_text', sql.NVarChar(1000), profile.personality_text)
    .input('speaks_languages', sql.NVarChar(255), profile.speaks_languages)
    .input('budget_min_eur', sql.Decimal(10, 2), profile.budget_min_eur)
    .input('budget_max_eur', sql.Decimal(10, 2), profile.budget_max_eur)
    .input('preferred_gender_of_flatmates', sql.NVarChar(100), profile.preferred_gender_of_flatmates)
    .query(
      `IF EXISTS (SELECT 1 FROM [ApplicantProfiles] WHERE user_id = @user_id)
         UPDATE [ApplicantProfiles]
         SET gender = @gender, age = @age, occupation = @occupation,
             employment_status = @employment_status, education_level = @education_level,
             lifestyle_tags = @lifestyle_tags, habits_text = @habits_text,
             personality_text = @personality_text, speaks_languages = @speaks_languages,
             budget_min_eur = @budget_min_eur, budget_max_eur = @budget_max_eur,
             preferred_gender_of_flatmates = @preferred_gender_of_flatmates
         WHERE user_id = @user_id
       ELSE
         INSERT INTO [ApplicantProfiles] (user_id, gender, age, occupation, employment_status,
                                         education_level, lifestyle_tags, habits_text,
                                         personality_text, speaks_languages, budget_min_eur,
                                         budget_max_eur, preferred_gender_of_flatmates)
         VALUES (@user_id, @gender, @age, @occupation, @employment_status, @education_level,
                 @lifestyle_tags, @habits_text, @personality_text, @speaks_languages,
                 @budget_min_eur, @budget_max_eur, @preferred_gender_of_flatmates)`
    );

  return profile;
}

beforeAll(async () => {
  try {
    await initializeTestDatabase();
  } catch (error) {
    console.warn('Database not available for integration tests (expected for unit tests)');
  }
});

afterEach(async () => {
  try {
    await cleanupDatabase();
  } catch (error) {
    // Silently fail cleanup if database is not available
  }
});

module.exports = {
  TEST_TIMEOUT,
  initializeTestDatabase,
  cleanupDatabase,
  seedUser,
  seedApartment,
  seedApartmentProfile,
};
