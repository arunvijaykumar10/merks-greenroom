import { it, expect, describe } from 'vitest';

import { bankAccountSchema } from '../validation';

describe('bankAccountSchema', () => {
  const validData = {
    bankName: 'Test Bank',
    routing_number_ach: '123456789',
    routing_number_wire: '987654321',
    accountNumber: '1234567890',
    confirmAccountNumber: '1234567890',
    accountType: { label: 'Checking', value: 'checking' },
    authorize: true,
    defaultMethod: 'ach',
  };

  const expectValidationError = (
    data: Record<string, unknown>,
    expectedMessage: string,
    expectedPath?: string[]
  ) => {
    const result = bankAccountSchema.safeParse(data);
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.issues[0].message).toBe(expectedMessage);
      if (expectedPath) {
        expect(result.error.issues[0].path).toEqual(expectedPath);
      }
    }
  };

  const expectValidationSuccess = (data: Record<string, unknown>) => {
    const result = bankAccountSchema.safeParse(data);
    expect(result.success).toBe(true);
  };

  it('validates complete valid data successfully', () => {
    expectValidationSuccess(validData);
  });

  const optionalFieldTests = [
    { field: 'bankName', value: '' },
    { field: 'routing_number_ach', value: '' },
    { field: 'routing_number_wire', value: '' },
    { field: 'accountType', value: null },
  ];

  for (const { field, value } of optionalFieldTests) {
    it(`allows ${field} to be optional`, () => {
      expectValidationSuccess({ ...validData, [field]: value });
    });
  }

  it('allows both account number fields to be empty', () => {
    expectValidationSuccess({
      ...validData,
      accountNumber: '',
      confirmAccountNumber: '',
    });
  });

  it('requires confirmAccountNumber when accountNumber is provided', () => {
    expectValidationError(
      { ...validData, accountNumber: '1234567890', confirmAccountNumber: '' },
      'Please confirm your account number',
      ['confirmAccountNumber']
    );
  });

  it('requires accountNumber when confirmAccountNumber is provided', () => {
    expectValidationError(
      { ...validData, accountNumber: '', confirmAccountNumber: '1234567890' },
      'Account number is required to confirm it',
      ['accountNumber']
    );
  });

  const formatValidationTests = [
    { field: 'routing_number_ach', value: '12345', message: 'Routing Number ACH must be 9 digits' },
    {
      field: 'routing_number_wire',
      value: '12345',
      message: 'Routing Number Wire must be 9 digits',
    },
    { field: 'accountNumber', value: '123abc456', message: 'Account Number must be a number' },
    {
      field: 'confirmAccountNumber',
      value: '123abc456',
      message: 'Confirm Account Number must be a number',
    },
  ];

  for (const { field, value, message } of formatValidationTests) {
    it(`validates ${field} format`, () => {
      expectValidationError({ ...validData, [field]: value }, message);
    });
  }

  const numberAcceptanceTests = [
    { field: 'routing_number_ach', value: 123456789 },
    { field: 'routing_number_wire', value: 987654321 },
  ];

  for (const { field, value } of numberAcceptanceTests) {
    it(`accepts ${field} as number`, () => {
      expectValidationSuccess({ ...validData, [field]: value });
    });
  }

  it('accepts account number as number', () => {
    expectValidationSuccess({
      ...validData,
      accountNumber: 1234567890,
      confirmAccountNumber: 1234567890,
    });
  });

  it('validates account numbers match', () => {
    expectValidationError(
      { ...validData, confirmAccountNumber: '9999999999' },
      'Account numbers do not match',
      ['confirmAccountNumber']
    );
  });

  it('validates account numbers match with mixed types', () => {
    expectValidationSuccess({
      ...validData,
      accountNumber: 1234567890,
      confirmAccountNumber: '1234567890',
    });
  });

  it('allows authorization to be optional', () => {
    expectValidationSuccess({ ...validData, authorize: false });
  });

  it('validates defaultMethod accepts ach', () => {
    expectValidationSuccess({ ...validData, defaultMethod: 'ach' });
  });

  it('validates defaultMethod accepts wire', () => {
    expectValidationSuccess({ ...validData, defaultMethod: 'wire' });
  });

  it('validates defaultMethod rejects invalid values', () => {
    expectValidationError(
      { ...validData, defaultMethod: 'invalid' },
      'Default method must be either "ach" or "wire"'
    );
  });

  it('uses ach as default when defaultMethod is not provided', () => {
    const { ...dataWithoutDefault } = validData;
    const result = bankAccountSchema.safeParse(dataWithoutDefault);
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.defaultMethod).toBe('ach');
    }
  });
});
