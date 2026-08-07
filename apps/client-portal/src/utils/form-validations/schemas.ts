import { z } from 'zod';

// Common schema patterns
export const booleanSchema = z.union([z.string(), z.boolean()]).transform((val) => {
  if (typeof val === 'string') {
    return val.toLowerCase() === 'true';
  }
  return val;
});

export const optionalString = z.string().nullable().optional();
export const optionalNumber = z.number().nullable().optional();
export const optionalNumberOrString = z.union([z.number(), z.string()]).nullable().optional();
export const optionalDateOrString = z.union([z.string(), z.date()]).nullable().optional();
export const optionalBooleanSchema = booleanSchema.nullable().optional();

export const selectOptionSchema = z.object({ value: z.string(), label: z.string() });
export const selectOptionWithNumberSchema = z.object({
  value: z.union([z.string(), z.number()]),
  label: z.string(),
});
export const optionalSelectOrString = z
  .union([z.string(), selectOptionSchema])
  .nullable()
  .optional();
export const optionalSelectWithNumberOrString = z
  .union([z.string(), selectOptionWithNumberSchema])
  .nullable()
  .optional();
