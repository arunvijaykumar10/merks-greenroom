import { it, expect, describe } from 'vitest';

import { signatureSchema } from '../validation';

const createFile = (name: string, content = 'test') =>
  new File([content], `${name}.png`, { type: 'image/png' });

const expectValid = (data: any) => {
  const result = signatureSchema.safeParse(data);
  expect(result.success).toBe(true);
};

const expectInvalid = (data: any, expectedMessage?: string) => {
  const result = signatureSchema.safeParse(data);
  expect(result.success).toBe(false);
  if (expectedMessage && !result.success) {
    expect(result.error.issues[0].message).toBe(expectedMessage);
  }
};

describe('signatureSchema', () => {
  const testCases = [
    {
      name: 'validates single signature policy with signature file',
      data: { signature_policy: 'single', signature: createFile('signature') },
      valid: true,
    },
    {
      name: 'requires signature file for single policy',
      data: { signature_policy: 'single' },
      valid: false,
      message: 'Signature is required',
    },
    {
      name: 'validates double signature policy with both signatures',
      data: {
        signature_policy: 'double',
        primary_signature: createFile('primary'),
        secondary_signature_type: 'upload',
        secondary_signature: createFile('secondary'),
      },
      valid: true,
    },
    {
      name: 'validates double signature policy with draw secondary signature',
      data: {
        signature_policy: 'double',
        primary_signature: createFile('primary'),
        secondary_signature_type: 'draw',
        secondary_signature: 'data:image/png;base64,test',
      },
      valid: true,
    },
    {
      name: 'accepts string values for signature fields',
      data: { signature_policy: 'single', signature: 'existing-signature-url' },
      valid: true,
    },
  ];

  testCases.forEach(({ name, data, valid, message }) => {
    it(name, () => {
      if (valid) {
        expectValid(data);
      } else {
        expectInvalid(data, message);
      }
    });
  });

  it('requires primary signature for double policy', () => {
    expectInvalid(
      {
        signature_policy: 'double',
        secondary_signature_type: 'upload',
        secondary_signature: createFile('secondary'),
      },
      'Primary Signature is required'
    );
  });

  it('requires secondary signature for double policy with upload type', () => {
    expectInvalid(
      {
        signature_policy: 'double',
        primary_signature: createFile('primary'),
        secondary_signature_type: 'upload',
      },
      'Secondary Signature is required'
    );
  });

  it('requires secondary signature for double policy with draw type', () => {
    expectInvalid(
      {
        signature_policy: 'double',
        primary_signature: createFile('primary'),
        secondary_signature_type: 'draw',
      },
      'Secondary Signature is required'
    );
  });

  it('validates signature policy enum values', () => {
    const result = signatureSchema.safeParse({
      signature_policy: 'invalid',
      signature: createFile('signature'),
    });
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.issues[0].code).toBe('invalid_enum_value');
    }
  });
});
