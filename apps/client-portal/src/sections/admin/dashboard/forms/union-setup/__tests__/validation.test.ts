import { it, expect, describe } from 'vitest';

import { unionSetupSchema } from '../validation';

describe('unionSetupSchema', () => {
  const expectValidationSuccess = (data: Record<string, unknown>) => {
    const result = unionSetupSchema.safeParse(data);
    expect(result.success).toBe(true);
  };

  const baseUnionData = {
    unionStatus: { label: 'Union', value: 'union' },
    union: { label: "Actor's Equity Association", value: "Actor's Equity Association" },
  };

  const completeAEAData = {
    ...baseUnionData,
    agreementType: {
      label: 'Equity/League Production Contract',
      value: 'Production',
    },
    musicalOrDramatic: { label: 'Musical', value: 'Musical' },
    aeaEmployerId: 'AEA123',
    aeaProductionTitle: 'Test Production',
    aeaBusinessRep: 'John Doe',
  };
  it('validates non-union status successfully', () => {
    expectValidationSuccess({ unionStatus: { label: 'Non-Union', value: 'non-union' } });
  });

  it('allows union field to be optional when unionStatus is Union', () => {
    expectValidationSuccess({ unionStatus: { label: 'Union', value: 'union' } });
  });

  it('allows agreementType to be optional when union is Actors Equity Association', () => {
    expectValidationSuccess(baseUnionData);
  });

  it('allows musicalOrDramatic to be optional for Production', () => {
    const data = {
      ...baseUnionData,
      agreementType: {
        label: 'Equity/League Production Contract',
        value: 'Production',
      },
    };
    expectValidationSuccess(data);
  });

  it('allows tier to be optional for development_agreement', () => {
    const data = {
      ...baseUnionData,
      agreementType: { label: 'Development Agreement', value: 'development_agreement' },
      aeaEmployerId: 'AEA123',
      aeaProductionTitle: 'Test',
      aeaBusinessRep: 'John Doe',
    };
    expectValidationSuccess(data);
  });

  it('allows AEA fields to be optional for non-29_hour_reading agreements', () => {
    const data = {
      ...baseUnionData,
      agreementType: {
        label: 'Equity/League Production Contract',
        value: 'Production',
      },
      musicalOrDramatic: { label: 'Musical', value: 'Musical' },
    };
    expectValidationSuccess(data);
  });

  it('does not require AEA fields for 29_hour_reading', () => {
    const data = {
      ...baseUnionData,
      agreementType: { label: '29 Hour Reading', value: '29_hour_reading' },
    };
    expectValidationSuccess(data);
  });

  it('handles object-type agreementType', () => {
    const data = {
      ...baseUnionData,
      agreementType: { label: 'Development Agreement', value: 'development_agreement' },
      tier: { label: 'Tier 1', value: 'Tier 1' },
      aeaEmployerId: 'AEA123',
      aeaProductionTitle: 'Test',
      aeaBusinessRep: 'John Doe',
    };
    expectValidationSuccess(data);
  });

  it('validates complete union setup successfully', () => {
    expectValidationSuccess(completeAEAData);
  });

  it('allows other unions without additional validation', () => {
    const data = {
      unionStatus: { label: 'Union', value: 'union' },
      union: { label: 'Other Union', value: 'Other Union' },
    };
    expectValidationSuccess(data);
  });
});
