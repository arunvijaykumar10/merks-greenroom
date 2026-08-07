import { z } from 'zod';

export const selectOrStringTransform = z
  .union([z.string(), z.object({ value: z.union([z.string(), z.number()]), label: z.string() })])
  .transform((val) => {
    if (typeof val === 'object' && val !== null && 'value' in val) {
      return String(val.value);
    }
    return val;
  })
  .nullable()
  .optional();

export const selectOrNumberTransform = z
  .union([
    z.string(),
    z.number(),
    z.object({ value: z.union([z.string(), z.number()]), label: z.string() }),
  ])
  .transform((val) => {
    if (typeof val === 'object' && val !== null && 'value' in val) {
      return val.value;
    }
    return val;
  })
  .nullable()
  .optional();
