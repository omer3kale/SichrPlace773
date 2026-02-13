const express = require('express');
const { parseNumberSafe, parseDateSafe, parseEnumSafe, addDays } = require('../lib/validators.js');
const { toSearchResultDTO } = require('../lib/dto.js');
const { apartments } = require('../fake-data.js');

const router = express.Router();

/**
 * @typedef {import('../lib/dto.js').RawApartmentRow} ApartmentRow
 * Row from MSSQL apartments table, supporting both snake_case (SQL) and camelCase (JS) variants.
 * Includes all fields defined in docs/sql/APARTMENTS-SCHEMA.sql.
 */

/**
 * @typedef {import('../lib/dto.js').SearchResultDTO} ApartmentListing
 * Apartment DTO returned to clients from GET /api/apartments endpoint.
 * All fields use camelCase (JavaScript convention).
 * Derived from ApartmentRow via toSearchResultDTO() transformation.
 * Note: does not expose internal fields like landlord_id, status, created_at, updated_at, is_active.
 */

/**
 * @typedef {Object} LandlordSummary
 * @property {string} id - Landlord GUID (primary key from Landlords table)
 * @property {string | null} companyName - Company/business name (optional)
 * @property {string | null} contactName - Primary contact person name (optional)
 * @property {string} email - Contact email (always present, required)
 * @property {string | null} phone - Contact phone number (optional)
 * @property {string | null} city - Primary city for operations (optional)
 * 
 * Derived from Landlords SQL table via toLandlordSummary() transformation.
 * Does NOT expose: user_id, created_at, updated_at (internal/sensitive fields).
 * Used in apartment detail views, landlord dashboard, and viewing request workflows.
 */

/**
 * Helper: Transform Landlords SQL row (snake_case) to LandlordSummary DTO (camelCase)
 * Excludes internal fields: user_id, created_at, updated_at
 * @param {Object} sqlRow - Raw row from Landlords table
 * @param {string} sqlRow.id
 * @param {string} sqlRow.company_name
 * @param {string} sqlRow.contact_name
 * @param {string} sqlRow.email
 * @param {string} sqlRow.phone
 * @param {string} sqlRow.city
 * @returns {LandlordSummary}
 */
function toLandlordSummary(sqlRow) {
  if (!sqlRow) return {};
  return {
    id: sqlRow.id,
    companyName: sqlRow.company_name,
    contactName: sqlRow.contact_name,
    email: sqlRow.email,
    phone: sqlRow.phone,
    city: sqlRow.city,
  };
}

/**
 * Helper: Extract URL window for a listing (accounts for flexible timeslots)
 * @param {ApartmentListing} listing
 * @returns {{ start: Date | null, end: Date | null, flexible: boolean }}
 */
function listingWindow(listing) {
  const moveIn = listing.moveInDate;
  const earliest = listing.earliestMoveIn;
  const moveOut = listing.moveOutDate;
  const flexible = !!listing.flexibleTimeslot;

  const start = flexible && earliest ? earliest : moveIn;
  const end = moveOut || null;

  return { start, end, flexible };
}

/**
 * Phase 1: Apply strict date filters
 * Returns listings that fit all date constraints exactly
 * @param {ApartmentListing[]} listings
 * @param {{ mvid: Date | null, mvod: Date | null, emvid: Date | null, flex: string | undefined }} params
 * @returns {ApartmentListing[]}
 */
function applyStrictDateFilter(listings, { mvid, mvod, emvid, flex }) {
  const requireFlexible = flex === 'true';

  if (!mvid && !mvod && !emvid && !requireFlexible) {
    return listings;
  }

  return listings.filter((a) => {
    const { start, end, flexible } = listingWindow(a);

    if (!start) return false;

    if (requireFlexible && !flexible) return false;

    if (emvid && start > emvid) return false;

    if (mvid) {
      if (mvid < start) return false;
      if (end && mvid > end) return false;
    }

    if (mvod) {
      if (mvid && mvod < mvid) return false;
      if (mvod < start) return false;
      if (end && mvod > end) return false;
    }

    return true;
  });
}

/**
 * Phase 2: Apply soft date filter (fallback)
 * Widens search to ±14 days around emvid
 * Only used if strict filter returns 0 results
 * @param {ApartmentListing[]} listings
 * @param {{ emvid: Date | null }} params
 * @returns {ApartmentListing[]}
 */
function applySoftEmvidWindow(listings, { emvid }) {
  if (!emvid) return listings;

  const from = addDays(emvid, -14);
  const to = addDays(emvid, 14);

  return listings.filter((a) => {
    const { start } = listingWindow(a);
    if (!start) return false;
    return start >= from && start <= to;
  });
}

/**
 * GET /api/apartments
 * Search apartments with filtering by price, date, property type, amenities, etc.
 *
 * Query params:
 *   - city (string): Search by city name (substring match, case-insensitive)
 *   - pmin, pmax (number): Price range in EUR
 *   - pt (enum): Property type [shared-room, private-room, studio, apartment]
 *   - r, sb, db (number): Min rooms, single beds, double beds
 *   - mvid, mvod (ISO date): Requested move-in and move-out dates
 *   - emvid (ISO date): Earliest move-in date (triggers soft filter fallback if needed)
 *   - flex (boolean string): Require flexible timeslot
 *   - fur, pet (boolean string): Furnished and pets allowed flags
 *   - ex (boolean string): Exclude exchange offers
 *   - st (boolean string): Exclude short-term (≤14 days)
 *   - am (comma-separated codes): Amenities (wm, dr, dw, tv, lf, kt, ac, wf, ht, pb, wa)
 *
 * Response:
 *   { results: [apartment DTOs], soft: boolean }
 *
 * @param {import('express').Request} req
 * @param {import('express').Response} res
 */
router.get('/api/apartments', (req, res) => {
  const {
    city,
    mvid,
    mvod,
    emvid,
    flex,
    pmin,
    pmax,
    pt,
    r,
    sb,
    db,
    am,
    fur,
    ex,
    st,
    pet,
  } = req.query;

  let baseResults = apartments.filter((a) => a.isActive);

  if (city && typeof city === 'string') {
    const c = city.toLowerCase();
    baseResults = baseResults.filter((a) => a.city.toLowerCase().includes(c));
  }

  const parsedPmin = parseNumberSafe(pmin, 0, 10000);
  if (parsedPmin !== null) {
    baseResults = baseResults.filter((a) => a.monthlyRentEUR >= parsedPmin);
  }

  const parsedPmax = parseNumberSafe(pmax, 0, 10000);
  if (parsedPmax !== null) {
    baseResults = baseResults.filter((a) => a.monthlyRentEUR <= parsedPmax);
  }

  const parsedPt = parseEnumSafe(pt, [
    'shared-room',
    'private-room',
    'studio',
    'apartment',
  ]);
  if (parsedPt !== null) {
    baseResults = baseResults.filter((a) => a.propertyType === parsedPt);
  }

  const parsedRooms = parseNumberSafe(r, 0, 50);
  if (parsedRooms !== null) {
    baseResults = baseResults.filter((a) => (a.rooms ?? 0) >= parsedRooms);
  }

  const parsedSingleBeds = parseNumberSafe(sb, 0, 50);
  if (parsedSingleBeds !== null) {
    baseResults = baseResults.filter((a) => (a.singleBeds ?? 0) >= parsedSingleBeds);
  }

  const parsedDoubleBeds = parseNumberSafe(db, 0, 50);
  if (parsedDoubleBeds !== null) {
    baseResults = baseResults.filter((a) => (a.doubleBeds ?? 0) >= parsedDoubleBeds);
  }

  if (typeof fur === 'string') {
    if (fur === 'true') {
      baseResults = baseResults.filter((a) => !!a.furnished);
    } else if (fur === 'false') {
      baseResults = baseResults.filter((a) => !a.furnished);
    }
  }

  if (typeof pet === 'string') {
    if (pet === 'true') {
      baseResults = baseResults.filter((a) => !!a.petsAllowed);
    } else if (pet === 'false') {
      baseResults = baseResults.filter((a) => !a.petsAllowed);
    }
  }

  if (ex === 'true') {
    baseResults = baseResults.filter((a) => !a.isExchangeOffer);
  }

  if (st === 'true') {
    baseResults = baseResults.filter((a) => {
      if (typeof a.minStayDays !== 'number') return true;
      return a.minStayDays > 14;
    });
  }

  if (am && typeof am === 'string') {
    /** @type {{ [key: string]: (a: ApartmentListing) => boolean }} */
    const amenityMap = {
      wm: (/** @type {ApartmentListing} */ a) => !!a.hasWashingMachine,
      dr: (/** @type {ApartmentListing} */ a) => !!a.hasDryer,
      dw: (/** @type {ApartmentListing} */ a) => !!a.hasDishwasher,
      tv: (/** @type {ApartmentListing} */ a) => !!a.hasTV,
      lf: (/** @type {ApartmentListing} */ a) => !!a.hasLift,
      kt: (/** @type {ApartmentListing} */ a) => !!a.hasKitchen,
      ac: (/** @type {ApartmentListing} */ a) => !!a.hasAirCon,
      wf: (/** @type {ApartmentListing} */ a) => !!a.hasWifi,
      ht: (/** @type {ApartmentListing} */ a) => !!a.hasHeating,
      pb: (/** @type {ApartmentListing} */ a) => !!a.hasPrivateBathroom,
      wa: (/** @type {ApartmentListing} */ a) => !!a.wheelchairAccessible,
    };

    const keys = am
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);

    if (keys.length > 0) {
      baseResults = baseResults.filter((a) => {
        for (const key of keys) {
          const pred = amenityMap[key];
          if (!pred) return false;
          if (!pred(a)) return false;
        }
        return true;
      });
    }
  }

  const parsedMvid = parseDateSafe(mvid);
  const parsedMvod = parseDateSafe(mvod);
  const parsedEmvid = parseDateSafe(emvid);

  const strictParams = {
    mvid: parsedMvid,
    mvod: parsedMvod,
    emvid: parsedEmvid,
    flex,
  };

  /** @type {ApartmentListing[]} */
  let results = applyStrictDateFilter(baseResults, strictParams);

  let usedSoftFallback = false;

  if (results.length === 0 && parsedEmvid) {
    results = applySoftEmvidWindow(baseResults, { emvid: parsedEmvid });
    usedSoftFallback = true;
  }

  res.json({
    results: results.map((/** @type {ApartmentListing} */ apartment) => toSearchResultDTO(apartment)),
    soft: usedSoftFallback,
  });
});

module.exports = router;
