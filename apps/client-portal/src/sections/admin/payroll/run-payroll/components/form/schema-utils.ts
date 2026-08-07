import { z } from 'zod';

import { store } from 'src/redux/store';

export const createAmountSchema = (fieldName = 'Amount') =>
  z
    .union([z.number(), z.string()])
    .transform(Number)
    .pipe(
      z.number().refine((val) => val > 0, {
        message: `${fieldName} must be greater than 0`,
      })
    );

export const createRateSchema = (fieldName = 'Rate') => createAmountSchema(fieldName);

export const createUnitsSchema = (min = 1, fieldName = 'Units') =>
  z
    .union([z.number(), z.string()])
    .transform(Number)
    .pipe(
      z.number().refine((val) => val >= min, {
        message: `${fieldName} must be at least ${min}`,
      })
    );

export const createCostCodeSchema = () => {
  const hasClassCodes = store.getState().app.company?.has_class_codes;

  return hasClassCodes
    ? z
        .union([z.string(), z.object({ value: z.string() })])
        .transform((val) => (typeof val === 'string' ? val : val.value))
        .refine((val) => val && val.trim().length > 0, {
          message: 'Cost code is required',
        })
    : z
        .union([z.string(), z.object({ value: z.string() })])
        .transform((val) => (typeof val === 'string' ? val : val.value))
        .optional();
};

export const createRequiredStringSchema = (fieldName: string) =>
  z.string().refine((val) => !!val, {
    message: `${fieldName} is required`,
  });
