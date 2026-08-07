import dayjs from 'dayjs';
import { it, expect, describe } from 'vitest';

import { companyDetailsSchema } from '../validation';

describe('companyDetailsSchema', () => {
  const validData = {
    entityName: 'Test Company',
    entityType: 'LLC',
    fein: '12-3456789',
    phoneNumber: '5551234567',
    addressLine1: '123 Main St',
    addressLine2: 'Suite 100',
    city: 'New York',
    state: 'NY',
    zipCode: '10001',
    payFrequency: 'weekly',
    payPeriod: 'current',
    payScheduleStart: dayjs().add(1, 'week').day(1).format('YYYY-MM-DD'),
    checkNumber: 1001,
  };

  const expectValidationError = (data: Record<string, unknown>, expectedMessage: string) => {
    const result = companyDetailsSchema.safeParse(data);
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.issues[0].message).toBe(expectedMessage);
    }
  };

  const expectValidationSuccess = (data: Record<string, unknown>) => {
    const result = companyDetailsSchema.safeParse(data);
    expect(result.success).toBe(true);
  };

  it('validates complete valid data successfully', () => {
    expectValidationSuccess(validData);
  });

  const optionalFieldTests = [
    { field: 'entityName', value: null },
    { field: 'entityType', value: null },
    { field: 'fein', value: null },
    { field: 'phoneNumber', value: null },
    { field: 'addressLine1', value: null },
    { field: 'city', value: null },
    { field: 'state', value: null },
    { field: 'zipCode', value: null },
    { field: 'payFrequency', value: undefined },
    { field: 'payPeriod', value: undefined },
    { field: 'payScheduleStart', value: null },
    { field: 'checkNumber', value: null },
  ];

  optionalFieldTests.forEach(({ field, value }) => {
    it(`allows ${field} to be optional`, () => {
      expectValidationSuccess({ ...validData, [field]: value });
    });
  });

  it('validates FEIN format', () => {
    expectValidationError(
      { ...validData, fein: '123456789' },
      'FEIN must be in the format XX-XXXXXXX'
    );
  });

  const numberFieldTests = [
    { field: 'phoneNumber', value: 5551234567 },
    { field: 'zipCode', value: 10001 },
    { field: 'checkNumber', value: 1001 },
  ];

  numberFieldTests.forEach(({ field, value }) => {
    it(`accepts ${field} as number`, () => {
      expectValidationSuccess({ ...validData, [field]: value });
    });
  });

  it('allows empty address line 2', () => {
    expectValidationSuccess({ ...validData, addressLine2: undefined });
  });

  describe('addressLine1 validation', () => {
    it('requires at least one alphabet', () => {
      expectValidationError(
        { ...validData, addressLine1: '123 456' },
        'Address Line 1 must contain at least one alphabet'
      );
    });

    it('allows valid characters', () => {
      expectValidationSuccess({ ...validData, addressLine1: '123 Main St #4A' });
    });

    it('rejects invalid characters', () => {
      expectValidationError(
        { ...validData, addressLine1: '123 Main St @' },
        "Address Line 1 can only contain letters, numbers, spaces, and ()-,/#.'& characters"
      );
    });

    it('enforces 60 character limit', () => {
      expectValidationError(
        { ...validData, addressLine1: 'A'.repeat(61) },
        'Address Line 1 must be 60 characters or less'
      );
    });

    it('limits special characters to 5', () => {
      expectValidationError(
        { ...validData, addressLine1: "Main St-#.&/'-extra" },
        'Address Line 1 can have maximum 5 special characters'
      );
    });
  });

  describe('addressLine2 validation', () => {
    it('requires at least one alphabet', () => {
      expectValidationError(
        { ...validData, addressLine2: '123 456' },
        'Address Line 2 must contain at least one alphabet'
      );
    });

    it('allows valid characters', () => {
      expectValidationSuccess({ ...validData, addressLine2: 'Suite #100' });
    });

    it('rejects invalid characters', () => {
      expectValidationError(
        { ...validData, addressLine2: 'Suite @100' },
        "Address Line 2 can only contain letters, numbers, spaces, and ()-,/#.'& characters"
      );
    });

    it('enforces 60 character limit', () => {
      expectValidationError(
        { ...validData, addressLine2: 'A'.repeat(61) },
        'Address Line 2 must be 60 characters or less'
      );
    });

    it('limits special characters to 5', () => {
      expectValidationError(
        { ...validData, addressLine2: "Suite-#.&/'-extra" },
        'Address Line 2 can have maximum 5 special characters'
      );
    });
  });

  describe('payScheduleStart validation', () => {
    it('requires date to be at least 3 days from today', () => {
      const tomorrow = dayjs().add(1, 'day').format('YYYY-MM-DD');
      expectValidationError(
        { ...validData, payScheduleStart: tomorrow },
        'Date must be at least 3 days from today'
      );
    });

    it('requires date to be Monday through Thursday', () => {
      const nextSunday = dayjs().day(7).format('YYYY-MM-DD');
      expectValidationError(
        { ...validData, payScheduleStart: nextSunday },
        'Date must be Monday through Thursday'
      );
    });

    it('accepts valid date (Monday, 3+ days from today)', () => {
      const validMonday = dayjs().add(1, 'week').day(1).format('YYYY-MM-DD');
      expectValidationSuccess({ ...validData, payScheduleStart: validMonday });
    });
  });

  describe('city validation', () => {
    it('allows valid city names', () => {
      expectValidationSuccess({ ...validData, city: 'New York' });
      expectValidationSuccess({ ...validData, city: 'St. Louis' });
      expectValidationSuccess({ ...validData, city: "O'Connor" });
    });

    it('rejects invalid characters', () => {
      expectValidationError(
        { ...validData, city: 'New York123' },
        'City contains invalid characters'
      );
    });

    it('enforces 100 character limit', () => {
      expectValidationError(
        { ...validData, city: 'A'.repeat(101) },
        'City must be 100 characters or less'
      );
    });
  });
});
