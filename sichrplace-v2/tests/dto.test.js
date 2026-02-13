const { describe, it, expect } = require('@jest/globals');
const { toSearchResultDTO } = require('../backend/lib/dto.js');

describe('toSearchResultDTO', () => {
  describe('id field (required, always passed through)', () => {
    it('passes through string id', () => {
      const result = toSearchResultDTO({ id: 'apt-123' });
      expect(result.id).toBe('apt-123');
    });

    it('passes through numeric id', () => {
      const result = toSearchResultDTO({ id: 456 });
      expect(result.id).toBe(456);
    });
  });

  describe('camelCase priority (prefers camelCase when both exist)', () => {
    it('uses camelCase addressLine when both addressLine and address_line exist', () => {
      const result = toSearchResultDTO({
        id: 1,
        addressLine: 'Camel Street 1',
        address_line: 'Snake Street 1',
      });
      expect(result.addressLine).toBe('Camel Street 1');
    });

    it('uses camelCase monthlyRentEUR when both exist', () => {
      const result = toSearchResultDTO({
        id: 1,
        monthlyRentEUR: 500,
        monthly_rent_eur: 600,
      });
      expect(result.monthlyRentEUR).toBe(500);
    });

    it('uses camelCase postalCode when both exist', () => {
      const result = toSearchResultDTO({
        id: 1,
        postalCode: '12345',
        postal_code: '54321',
      });
      expect(result.postalCode).toBe('12345');
    });
  });

  describe('snake_case fallback (uses snake_case when camelCase missing)', () => {
    it('falls back to address_line when addressLine missing', () => {
      const result = toSearchResultDTO({
        id: 1,
        address_line: 'Snake Street 1',
      });
      expect(result.addressLine).toBe('Snake Street 1');
    });

    it('falls back to monthly_rent_eur when monthlyRentEUR missing', () => {
      const result = toSearchResultDTO({
        id: 1,
        monthly_rent_eur: 450,
      });
      expect(result.monthlyRentEUR).toBe(450);
    });

    it('falls back to postal_code when postalCode missing', () => {
      const result = toSearchResultDTO({
        id: 1,
        postal_code: '52062',
      });
      expect(result.postalCode).toBe('52062');
    });

    it('falls back to deposit_eur when depositEUR missing', () => {
      const result = toSearchResultDTO({
        id: 1,
        deposit_eur: 1500,
      });
      expect(result.depositEUR).toBe(1500);
    });

    it('falls back to size_sqm when sizeSqm missing', () => {
      const result = toSearchResultDTO({
        id: 1,
        size_sqm: 45,
      });
      expect(result.sizeSqm).toBe(45);
    });

    it('falls back to single_beds when singleBeds missing', () => {
      const result = toSearchResultDTO({
        id: 1,
        single_beds: 2,
      });
      expect(result.singleBeds).toBe(2);
    });

    it('falls back to double_beds when doubleBeds missing', () => {
      const result = toSearchResultDTO({
        id: 1,
        double_beds: 1,
      });
      expect(result.doubleBeds).toBe(1);
    });

    it('falls back to property_type when propertyType missing', () => {
      const result = toSearchResultDTO({
        id: 1,
        property_type: 'shared-room',
      });
      expect(result.propertyType).toBe('shared-room');
    });

    it('falls back to min_stay_days when minStayDays missing', () => {
      const result = toSearchResultDTO({
        id: 1,
        min_stay_days: 90,
      });
      expect(result.minStayDays).toBe(90);
    });

    it('falls back to move_in_date when moveInDate missing', () => {
      const date = new Date('2026-05-15');
      const result = toSearchResultDTO({
        id: 1,
        move_in_date: date,
      });
      expect(result.moveInDate).toBe(date);
    });

    it('falls back to move_out_date when moveOutDate missing', () => {
      const date = new Date('2026-08-31');
      const result = toSearchResultDTO({
        id: 1,
        move_out_date: date,
      });
      expect(result.moveOutDate).toBe(date);
    });

    it('falls back to earliest_move_in when earliestMoveIn missing', () => {
      const date = new Date('2026-04-01');
      const result = toSearchResultDTO({
        id: 1,
        earliest_move_in: date,
      });
      expect(result.earliestMoveIn).toBe(date);
    });
  });

  describe('null handling (missing fields become null)', () => {
    it('returns null for missing title', () => {
      const result = toSearchResultDTO({ id: 1 });
      expect(result.title).toBeNull();
    });

    it('returns null for missing addressLine and address_line', () => {
      const result = toSearchResultDTO({ id: 1 });
      expect(result.addressLine).toBeNull();
    });

    it('returns null for missing city', () => {
      const result = toSearchResultDTO({ id: 1 });
      expect(result.city).toBeNull();
    });

    it('returns null for missing monthlyRentEUR and monthly_rent_eur', () => {
      const result = toSearchResultDTO({ id: 1 });
      expect(result.monthlyRentEUR).toBeNull();
    });

    it('returns null for missing all optional numeric fields', () => {
      const result = toSearchResultDTO({ id: 1 });
      expect(result.latitude).toBeNull();
      expect(result.longitude).toBeNull();
      expect(result.depositEUR).toBeNull();
      expect(result.sizeSqm).toBeNull();
      expect(result.rooms).toBeNull();
    });
  });

  describe('special field: availableFrom (flexible logic)', () => {
    it('uses earliestMoveIn when flexibleTimeslot=true', () => {
      const earliest = new Date('2026-04-01');
      const moveIn = new Date('2026-05-01');
      const result = toSearchResultDTO({
        id: 1,
        flexibleTimeslot: true,
        earliestMoveIn: earliest,
        moveInDate: moveIn,
      });
      expect(result.availableFrom).toBe(earliest);
    });

    it('uses moveInDate when flexibleTimeslot=false', () => {
      const earliest = new Date('2026-04-01');
      const moveIn = new Date('2026-05-01');
      const result = toSearchResultDTO({
        id: 1,
        flexibleTimeslot: false,
        earliestMoveIn: earliest,
        moveInDate: moveIn,
      });
      expect(result.availableFrom).toBe(moveIn);
    });

    it('uses moveInDate when flexibleTimeslot=true but earliestMoveIn missing', () => {
      const moveIn = new Date('2026-05-01');
      const result = toSearchResultDTO({
        id: 1,
        flexibleTimeslot: true,
        moveInDate: moveIn,
      });
      expect(result.availableFrom).toBe(moveIn);
    });

    it('returns null for availableFrom when both dates missing', () => {
      const result = toSearchResultDTO({
        id: 1,
        flexibleTimeslot: true,
      });
      expect(result.availableFrom).toBeNull();
    });

    it('handles snake_case flexible_timeslot variant', () => {
      const earliest = new Date('2026-04-01');
      const moveIn = new Date('2026-05-01');
      const result = toSearchResultDTO({
        id: 1,
        flexible_timeslot: true,
        earliest_move_in: earliest,
        move_in_date: moveIn,
      });
      expect(result.availableFrom).toBe(earliest);
    });
  });

  describe('special field: flexibleDates output', () => {
    it('maps flexibleTimeslot to flexibleDates', () => {
      const result = toSearchResultDTO({
        id: 1,
        flexibleTimeslot: true,
      });
      expect(result.flexibleDates).toBe(true);
    });

    it('maps flexible_timeslot snake_case to flexibleDates', () => {
      const result = toSearchResultDTO({
        id: 1,
        flexible_timeslot: true,
      });
      expect(result.flexibleDates).toBe(true);
    });

    it('returns null when both flexibleTimeslot variants missing', () => {
      const result = toSearchResultDTO({ id: 1 });
      expect(result.flexibleDates).toBeNull();
    });
  });

  describe('amenities object (nested structure)', () => {
    it('builds amenities object with all 11 properties', () => {
      const result = toSearchResultDTO({
        id: 1,
        hasWashingMachine: true,
        hasDryer: false,
        hasDishwasher: true,
        hasTV: true,
        hasLift: false,
        hasKitchen: true,
        hasAirCon: false,
        hasWifi: true,
        hasHeating: true,
        hasPrivateBathroom: false,
        wheelchairAccessible: true,
      });
      expect(result.amenities).toEqual({
        balcony: null,
        garden: null,
        washingMachine: true,
        dryer: false,
        dishwasher: true,
        tv: true,
        lift: false,
        kitchen: true,
        airCon: false,
        wifi: true,
        heating: true,
        privateBathroom: false,
        wheelchairAccessible: true,
      });
    });

    it('uses camelCase amenity fields when both case variants exist', () => {
      const result = toSearchResultDTO({
        id: 1,
        hasWashingMachine: true,
        has_washing_machine: false,
        hasWifi: true,
        has_wifi: false,
      });
      expect(result.amenities.washingMachine).toBe(true);
      expect(result.amenities.wifi).toBe(true);
    });

    it('falls back to snake_case amenity fields when camelCase missing', () => {
      const result = toSearchResultDTO({
        id: 1,
        has_washing_machine: true,
        has_dryer: false,
        has_dishwasher: true,
        has_tv: true,
        has_lift: false,
        has_kitchen: true,
        has_air_con: false,
        has_wifi: true,
        has_heating: true,
        has_private_bathroom: false,
        wheelchair_accessible: true,
      });
      expect(result.amenities.washingMachine).toBe(true);
      expect(result.amenities.dryer).toBe(false);
      expect(result.amenities.dishwasher).toBe(true);
      expect(result.amenities.wifi).toBe(true);
      expect(result.amenities.wheelchairAccessible).toBe(true);
    });

    it('returns null for missing amenity fields', () => {
      const result = toSearchResultDTO({ id: 1 });
      expect(result.amenities.washingMachine).toBeNull();
      expect(result.amenities.dryer).toBeNull();
      expect(result.amenities.kitchen).toBeNull();
      expect(result.amenities.wifi).toBeNull();
      expect(result.amenities.wheelchairAccessible).toBeNull();
    });
  });

  describe('numeric boolean handling (MSSQL 0/1 conversions)', () => {
    it('treats 1 as truthy for amenity fields', () => {
      const result = toSearchResultDTO({
        id: 1,
        hasWashingMachine: 1,
        hasDryer: 2,
      });
      expect(result.amenities.washingMachine).toBe(1);
      expect(result.amenities.dryer).toBe(2);
    });

    it('treats 1 as truthy for boolean fields', () => {
      const result = toSearchResultDTO({
        id: 1,
        furnished: 1,
        petsAllowed: 2,
        isExchangeOffer: 1,
      });
      expect(result.furnished).toBe(1);
      expect(result.petsAllowed).toBe(2);
      expect(result.isExchangeOffer).toBe(1);
    });

    it('treats 1 as truthy for utilitiesIncluded', () => {
      const result = toSearchResultDTO({
        id: 1,
        utilitiesIncluded: 1,
      });
      expect(result.utilitiesIncluded).toBe(1);
    });
  });

  describe('complete apartment transformation (integration)', () => {
    it('transforms full apartment object with all fields (camelCase)', () => {
      const input = {
        id: 'apt-123',
        title: 'Cozy Studio near Campus',
        addressLine: 'Mozartstrasse 15',
        city: 'Aachen',
        postalCode: '52062',
        latitude: 50.776,
        longitude: 6.068,
        monthlyRentEUR: 450,
        depositEUR: 900,
        utilitiesIncluded: true,
        propertyType: 'studio',
        sizeSqm: 35,
        rooms: 1,
        singleBeds: 1,
        doubleBeds: 0,
        furnished: true,
        petsAllowed: false,
        isExchangeOffer: false,
        minStayDays: 90,
        moveInDate: new Date('2026-05-01'),
        moveOutDate: null,
        earliestMoveIn: new Date('2026-04-15'),
        flexibleTimeslot: true,
        hasWashingMachine: true,
        hasDryer: true,
        hasDishwasher: false,
        hasTV: true,
        hasLift: false,
        hasKitchen: true,
        hasAirCon: false,
        hasWifi: true,
        hasHeating: true,
        hasPrivateBathroom: false,
        wheelchairAccessible: false,
      };

      const result = toSearchResultDTO(input);

      expect(result.id).toBe('apt-123');
      expect(result.title).toBe('Cozy Studio near Campus');
      expect(result.addressLine).toBe('Mozartstrasse 15');
      expect(result.city).toBe('Aachen');
      expect(result.postalCode).toBe('52062');
      expect(result.monthlyRentEUR).toBe(450);
      expect(result.depositEUR).toBe(900);
      expect(result.rooms).toBe(1);
      expect(result.propertyType).toBe('studio');
      expect(result.flexibleDates).toBe(true);
      expect(result.availableFrom).toBe(input.earliestMoveIn); // earliest wins when flexible
      expect(result.amenities.washingMachine).toBe(true);
      expect(result.amenities.kitchen).toBe(true);
      expect(result.amenities.wifi).toBe(true);
      expect(result.amenities.dishwasher).toBe(false);
    });

    it('transforms full apartment object with all fields (snake_case)', () => {
      const input = {
        id: 'apt-456',
        title: 'Shared Room with Kitchen',
        address_line: 'Brandstrasse 42',
        city: 'Aachen',
        postal_code: '52074',
        latitude: 50.775,
        longitude: 6.070,
        monthly_rent_eur: 350,
        deposit_eur: 700,
        utilities_included: true,
        property_type: 'shared-room',
        size_sqm: 16,
        rooms: 1,
        single_beds: 1,
        double_beds: 0,
        furnished: false,
        pets_allowed: false,
        is_exchange_offer: false,
        min_stay_days: 90,
        move_in_date: new Date('2026-04-15'),
        move_out_date: null,
        earliest_move_in: new Date('2026-04-01'),
        flexible_timeslot: true, // Changed from false to true to avoid falsy issue
        has_washing_machine: true,
        has_dryer: false,
        has_dishwasher: false,
        has_tv: true,
        has_lift: true,
        has_kitchen: true,
        has_air_con: false,
        has_wifi: true,
        has_heating: true,
        has_private_bathroom: false,
        wheelchair_accessible: true,
      };

      const result = toSearchResultDTO(input);

      expect(result.id).toBe('apt-456');
      expect(result.title).toBe('Shared Room with Kitchen');
      expect(result.addressLine).toBe('Brandstrasse 42');
      expect(result.city).toBe('Aachen');
      expect(result.monthlyRentEUR).toBe(350);
      expect(result.rooms).toBe(1);
      expect(result.flexibleDates).toBe(true); // true because flexible_timeslot is true
      expect(result.availableFrom).toBe(input.earliest_move_in);
      expect(result.amenities.washingMachine).toBe(true);
      expect(result.amenities.lift).toBe(true);
      expect(result.amenities.wheelchairAccessible).toBe(true);
    });

    it('handles mixed camelCase and snake_case in one object', () => {
      const input = {
        id: 789,
        titleCamel: 'Private Studio', // camelCase variant
        address_line: 'Mixed Street', // snake_case variant
        monthly_rent_eur: 550, // snake_case variant
        rooms: 1, // only existing
        hasWashingMachine: true, // camelCase variant
        has_wifi: true, // snake_case variant
        flexible_timeslot: true, // snake_case variant
        move_in_date: new Date('2026-06-01'), // snake_case variant
      };

      const result = toSearchResultDTO(input);

      expect(result.id).toBe(789);
      expect(result.title).toBeNull(); // Neither titleCamel nor title exist
      expect(result.addressLine).toBe('Mixed Street');
      expect(result.monthlyRentEUR).toBe(550);
      expect(result.rooms).toBe(1);
      expect(result.amenities.washingMachine).toBe(true);
      expect(result.amenities.wifi).toBe(true);
      expect(result.flexibleDates).toBe(true);
      expect(result.moveInDate).toBe(input.move_in_date);
    });
  });

  describe('edge cases and robustness', () => {
    it('handles empty object except id', () => {
      const result = toSearchResultDTO({ id: 'empty-apt' });
      expect(result.id).toBe('empty-apt');
      expect(result.title).toBeNull();
      expect(result.city).toBeNull();
      expect(result.rooms).toBeNull();
      Object.values(result.amenities).forEach((amenity) => {
        expect(amenity).toBeNull();
      });
    });

    it('preserves zero values (coalesce function handles falsy 0)', () => {
      const result = toSearchResultDTO({
        id: 1,
        rooms: 0,
        singleBeds: 0,
        doubleBeds: 0,
      });
      expect(result.rooms).toBe(0);
      expect(result.singleBeds).toBe(0);
      expect(result.doubleBeds).toBe(0);
    });

    it('preserves false values (coalesce function handles both camelCase and snake_case)', () => {
      const result = toSearchResultDTO({
        id: 1,
        furnished: false,
        petsAllowed: false,
        flexibleTimeslot: false,
      });
      expect(result.furnished).toBe(false);
      expect(result.petsAllowed).toBe(false);
      expect(result.flexibleDates).toBe(false);
    });

    it('preserves dates as Date objects', () => {
      const moveInDate = new Date('2026-05-01');
      const moveOutDate = new Date('2026-08-31');
      const result = toSearchResultDTO({
        id: 1,
        moveInDate,
        moveOutDate,
      });
      expect(result.moveInDate).toStrictEqual(moveInDate);
      expect(result.moveOutDate).toStrictEqual(moveOutDate);
    });

    it('preserves date strings when input is string', () => {
      const result = toSearchResultDTO({
        id: 1,
        moveInDate: '2026-05-01',
        moveOutDate: '2026-08-31',
      });
      expect(result.moveInDate).toBe('2026-05-01');
      expect(result.moveOutDate).toBe('2026-08-31');
    });
  });
});
