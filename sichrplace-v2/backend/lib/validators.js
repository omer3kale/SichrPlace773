/**
 * Safely parse and validate a numeric value within bounds.
 * Returns null if value is missing, NaN, or outside [min, max] range.
 *
 * @param {any} value - The value to parse
 * @param {number} min - Minimum allowed value (inclusive)
 * @param {number} max - Maximum allowed value (inclusive)
 * @returns {number|null} Parsed number or null if invalid
 *
 * @example
 * parseNumberSafe('100', 0, 1000)     // 100
 * parseNumberSafe('1001', 0, 1000)    // null (out of range)
 * parseNumberSafe('abc', 0, 1000)     // null (NaN)
 * parseNumberSafe(undefined, 0, 1000) // null (missing)
 */
function parseNumberSafe(value, min, max) {
  if (value === undefined || value === null || value === '') {
    return null;
  }

  const parsed = Number(value);

  if (Number.isNaN(parsed)) {
    console.warn(`Invalid number: ${value}`);
    return null;
  }

  if (parsed < min || parsed > max) {
    console.warn(
      `Number ${parsed} out of range [${min}, ${max}]`
    );
    return null;
  }

  return parsed;
}

/**
 * Safely parse and validate an ISO date string.
 * Returns null if value is missing, invalid ISO date, or outside 1900-2100 range.
 *
 * @param {any} value - ISO date string to parse (e.g., "2025-05-15")
 * @returns {Date|null} Date object or null if invalid
 *
 * @example
 * parseDateSafe('2025-05-15')  // Date(2025-05-15T00:00:00Z)
 * parseDateSafe('invalid')     // null
 * parseDateSafe('1850-01-01')  // null (before 1900)
 * parseDateSafe('2150-01-01')  // null (after 2100)
 */
function parseDateSafe(value) {
  if (value === undefined || value === null || value === '') {
    return null;
  }

  const date = new Date(value);

  // Check if date is valid (not Invalid Date)
  if (Number.isNaN(date.getTime())) {
    console.warn(`Invalid date format: ${value}`);
    return null;
  }

  const year = date.getFullYear();

  // Reject dates outside 1900-2100 range
  if (year < 1900 || year > 2100) {
    console.warn(
      `Date ${value} (year ${year}) outside allowed range [1900, 2100]`
    );
    return null;
  }

  return date;
}

/**
 * Safely parse and validate an enum value against allowed values.
 * Returns null if value is missing or not in allowedValues (case-insensitive).
 *
 * @param {any} value - The value to check
 * @param {string[]} allowedValues - Array of allowed values (case-insensitive match)
 * @returns {string|null} Original value from allowedValues or null if invalid
 *
 * @example
 * parseEnumSafe('tenant', ['tenant', 'landlord', 'admin'])       // 'tenant'
 * parseEnumSafe('TENANT', ['tenant', 'landlord', 'admin'])       // 'tenant'
 * parseEnumSafe('user', ['tenant', 'landlord', 'admin'])         // null
 * parseEnumSafe(undefined, ['tenant', 'landlord', 'admin'])      // null
 */
function parseEnumSafe(value, allowedValues) {
  if (value === undefined || value === null || value === '') {
    return null;
  }

  if (!Array.isArray(allowedValues) || allowedValues.length === 0) {
    console.warn('allowedValues must be a non-empty array');
    return null;
  }

  // Case-insensitive match
  const matched = allowedValues.find(
    (allowed) => allowed.toLowerCase() === String(value).toLowerCase()
  );

  if (!matched) {
    console.warn(
      `Value "${value}" not in allowed values: [${allowedValues.join(', ')}]`
    );
    return null;
  }

  return matched;
}

/**
 * Add days to a Date object, correctly handling month and year boundaries.
 *
 * @param {Date} date - Base date
 * @param {number} days - Number of days to add (can be negative to subtract)
 * @returns {Date} New Date object with days added
 *
 * @example
 * addDays(new Date('2025-01-31'), 1)  // 2025-02-01
 * addDays(new Date('2025-12-31'), 1)  // 2026-01-01
 * addDays(new Date('2025-05-15'), -5) // 2025-05-10
 */
function addDays(date, days) {
  const result = new Date(date);
  result.setDate(result.getDate() + days);
  return result;
}

module.exports = {
  parseNumberSafe,
  parseDateSafe,
  parseEnumSafe,
  addDays,
};
