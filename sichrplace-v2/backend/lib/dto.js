/**
 * @typedef {Object} RawApartmentRow
 * Raw row from MSSQL apartments table. Supports both snake_case (SQL) and camelCase (JS) variants.
 * The coalesce() function handles fallback between variants.
 *
 * Core identifiers and relations:
 * @property {string | number} id - Apartment UUID
 * @property {string | number} [landlord_id] - Landlord UUID (snake_case from SQL)
 *
 * Listing info:
 * @property {string} [title]
 * @property {string} [description]
 *
 * Location (both variants supported):
 * @property {string} [addressLine]
 * @property {string} [address_line]
 * @property {string} [city]
 * @property {string} [postalCode]
 * @property {string} [postal_code]
 * @property {number} [latitude]
 * @property {number} [longitude]
 *
 * Pricing and terms (both variants):
 * @property {number} [monthlyRentEUR]
 * @property {number} [monthly_rent_eur]
 * @property {number} [depositEUR]
 * @property {number} [deposit_eur]
 * @property {boolean | number} [utilitiesIncluded]
 * @property {boolean | number} [utilities_included]
 * @property {boolean | number} [wifiIncluded]
 * @property {boolean | number} [wifi_included]
 * @property {boolean | number} [cleaningIncluded]
 * @property {boolean | number} [cleaning_included]
 * @property {string} [otherIncluded]
 * @property {string} [other_included]
 *
 * Property details (both variants):
 * @property {string} [propertyType]
 * @property {string} [property_type]
 * @property {number} [sizeSqm]
 * @property {number} [size_sqm]
 * @property {number} [rooms]
 * @property {number} [singleBeds]
 * @property {number} [single_beds]
 * @property {number} [doubleBeds]
 * @property {number} [double_beds]
 *
 * Availability (both variants):
 * @property {Date | string} [moveInDate]
 * @property {Date | string} [move_in_date]
 * @property {Date | string} [moveOutDate]
 * @property {Date | string} [move_out_date]
 * @property {Date | string} [earliestMoveIn]
 * @property {Date | string} [earliest_move_in]
 * @property {boolean | number} [flexibleTimeslot]
 * @property {boolean | number} [flexible_timeslot]
 * @property {number} [minStayDays]
 * @property {number} [min_stay_days]
 *
 * Features and amenities (both variants):
 * @property {boolean | number} [furnished]
 * @property {boolean | number} [is_furnished]
 * @property {boolean | number} [petsAllowed]
 * @property {boolean | number} [pets_allowed]
 * @property {boolean | number} [isExchangeOffer]
 * @property {boolean | number} [accepts_exchange_offers]
 * @property {boolean | number} [hasBalcony]
 * @property {boolean | number} [has_balcony]
 * @property {boolean | number} [hasGarden]
 * @property {boolean | number} [has_garden]
 * @property {boolean | number} [hasWashingMachine]
 * @property {boolean | number} [has_washing_machine]
 * @property {boolean | number} [hasDryer]
 * @property {boolean | number} [has_dryer]
 * @property {boolean | number} [hasDishwasher]
 * @property {boolean | number} [has_dishwasher]
 * @property {boolean | number} [hasTV]
 * @property {boolean | number} [has_tv]
 * @property {boolean | number} [hasLift]
 * @property {boolean | number} [has_lift]
 * @property {boolean | number} [hasKitchen]
 * @property {boolean | number} [has_kitchen]
 * @property {boolean | number} [hasAirCon]
 * @property {boolean | number} [has_air_con]
 * @property {boolean | number} [hasWifi]
 * @property {boolean | number} [has_wifi]
 * @property {boolean | number} [hasHeating]
 * @property {boolean | number} [has_heating]
 * @property {boolean | number} [hasPrivateBathroom]
 * @property {boolean | number} [has_private_bathroom]
 * @property {boolean | number} [wheelchairAccessible]
 * @property {boolean | number} [wheelchair_accessible]
 *
 * Status and audit:
 * @property {boolean | number} [isActive]
 * @property {boolean | number} [is_active]
 * @property {string} [status]
 * @property {Date | string} [createdAt]
 * @property {Date | string} [created_at]
 * @property {Date | string} [updatedAt]
 * @property {Date | string} [updated_at]
 */

/**
 * @typedef {Object} SearchResultDTO
 * Apartment DTO returned to clients from GET /api/apartments and similar endpoints.
 * All fields use camelCase (JavaScript convention).
 * Null values indicate the field is not set or not publicly visible.
 *
 * @property {string | number} id
 * @property {string | null} title
 * @property {string | null} description
 * @property {string | null} addressLine
 * @property {string | null} city
 * @property {string | null} postalCode
 * @property {number | null} latitude
 * @property {number | null} longitude
 * @property {number | null} monthlyRentEUR
 * @property {number | null} depositEUR
 * @property {boolean | number | null} utilitiesIncluded
 * @property {boolean | number | null} wifiIncluded
 * @property {boolean | number | null} cleaningIncluded
 * @property {string | null} otherIncluded
 * @property {string | null} propertyType
 * @property {number | null} sizeSqm
 * @property {number | null} rooms
 * @property {number | null} singleBeds
 * @property {number | null} doubleBeds
 * @property {Date | string | null} moveInDate
 * @property {Date | string | null} moveOutDate
 * @property {Date | string | null} earliestMoveIn
 * @property {Date | string | null} availableFrom
 * @property {boolean | number | null} flexibleDates
 * @property {number | null} minStayDays
 * @property {boolean | number | null} furnished
 * @property {boolean | number | null} petsAllowed
 * @property {boolean | number | null} isExchangeOffer
 * @property {Object} amenities
 * @property {boolean | number | null} amenities.balcony
 * @property {boolean | number | null} amenities.garden
 * @property {boolean | number | null} amenities.washingMachine
 * @property {boolean | number | null} amenities.dryer
 * @property {boolean | number | null} amenities.dishwasher
 * @property {boolean | number | null} amenities.tv
 * @property {boolean | number | null} amenities.lift
 * @property {boolean | number | null} amenities.kitchen
 * @property {boolean | number | null} amenities.airCon
 * @property {boolean | number | null} amenities.wifi
 * @property {boolean | number | null} amenities.heating
 * @property {boolean | number | null} amenities.privateBathroom
 * @property {boolean | number | null} amenities.wheelchairAccessible
 */

/**
 * Transform apartment database/model object into search result DTO.
 * Never exposes: owner_id, created_at, updated_at, is_active, password, etc.
 *
 * @param {RawApartmentRow} apartment - Apartment model object
 * @returns {SearchResultDTO} Sanitized DTO for API response
 *
 * @example
 * toSearchResultDTO({
 *   id: '123',
 *   title: 'Cozy Studio',
 *   address_line: '123 Main St',
 *   monthlyRentEUR: 500,
 *   ...
 * })
 * // Returns: { id, title, addressLine, city, monthlyRentEUR, rooms, ... }
 */
/**
 * Helper to get value from either camelCase or snake_case variant.
 * Returns the first defined value, or null if both undefined.
 * @param {*} camelCaseValue
 * @param {*} snakeCaseValue
 * @returns {*}
 */
function coalesce(camelCaseValue, snakeCaseValue) {
  return camelCaseValue !== undefined ? camelCaseValue : (snakeCaseValue !== undefined ? snakeCaseValue : null);
}

function toSearchResultDTO(apartment) {
  // Calculate flexible dates (true if flexible_timeslot or flexibleTimeslot is truthy)
  const flexibleDates = coalesce(apartment.flexibleTimeslot, apartment.flexible_timeslot);
  
  // Calculate available from date
  // Priority: if flexible and has earliestMoveIn use that, otherwise fallback to moveInDate
  const earliestMoveIn = coalesce(apartment.earliestMoveIn, apartment.earliest_move_in);
  const moveInDate = coalesce(apartment.moveInDate, apartment.move_in_date);
  const availableFrom = flexibleDates && earliestMoveIn ? earliestMoveIn : moveInDate;

  return {
    id: apartment.id,
    title: coalesce(apartment.title, apartment.title),
    description: coalesce(apartment.description, apartment.description),
    addressLine: coalesce(apartment.addressLine, apartment.address_line),
    city: coalesce(apartment.city, apartment.city),
    postalCode: coalesce(apartment.postalCode, apartment.postal_code),
    latitude: coalesce(apartment.latitude, apartment.latitude),
    longitude: coalesce(apartment.longitude, apartment.longitude),
    monthlyRentEUR: coalesce(apartment.monthlyRentEUR, apartment.monthly_rent_eur),
    depositEUR: coalesce(apartment.depositEUR, apartment.deposit_eur),
    utilitiesIncluded: coalesce(apartment.utilitiesIncluded, apartment.utilities_included),
    wifiIncluded: coalesce(apartment.wifiIncluded, apartment.wifi_included),
    cleaningIncluded: coalesce(apartment.cleaningIncluded, apartment.cleaning_included),
    otherIncluded: coalesce(apartment.otherIncluded, apartment.other_included),
    propertyType: coalesce(apartment.propertyType, apartment.property_type),
    sizeSqm: coalesce(apartment.sizeSqm, apartment.size_sqm),
    rooms: coalesce(apartment.rooms, apartment.rooms),
    singleBeds: coalesce(apartment.singleBeds, apartment.single_beds),
    doubleBeds: coalesce(apartment.doubleBeds, apartment.double_beds),
    furnished: coalesce(apartment.furnished, apartment.is_furnished),
    petsAllowed: coalesce(apartment.petsAllowed, apartment.pets_allowed),
    isExchangeOffer: coalesce(apartment.isExchangeOffer, apartment.accepts_exchange_offers),
    minStayDays: coalesce(apartment.minStayDays, apartment.min_stay_days),
    moveInDate: coalesce(apartment.moveInDate, apartment.move_in_date),
    moveOutDate: coalesce(apartment.moveOutDate, apartment.move_out_date),
    earliestMoveIn: earliestMoveIn,
    availableFrom: availableFrom,
    flexibleDates: flexibleDates,
    amenities: {
      balcony: coalesce(apartment.hasBalcony, apartment.has_balcony),
      garden: coalesce(apartment.hasGarden, apartment.has_garden),
      washingMachine: coalesce(apartment.hasWashingMachine, apartment.has_washing_machine),
      dryer: coalesce(apartment.hasDryer, apartment.has_dryer),
      dishwasher: coalesce(apartment.hasDishwasher, apartment.has_dishwasher),
      tv: coalesce(apartment.hasTV, apartment.has_tv),
      lift: coalesce(apartment.hasLift, apartment.has_lift),
      kitchen: coalesce(apartment.hasKitchen, apartment.has_kitchen),
      airCon: coalesce(apartment.hasAirCon, apartment.has_air_con),
      wifi: coalesce(apartment.hasWifi, apartment.has_wifi),
      heating: coalesce(apartment.hasHeating, apartment.has_heating),
      privateBathroom: coalesce(apartment.hasPrivateBathroom, apartment.has_private_bathroom),
      wheelchairAccessible: coalesce(apartment.wheelchairAccessible, apartment.wheelchair_accessible),
    },
  };
}

module.exports = { toSearchResultDTO };
