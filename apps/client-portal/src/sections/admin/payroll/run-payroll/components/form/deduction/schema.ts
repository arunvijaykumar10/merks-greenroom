import { z } from 'zod';

import { createRateSchema, createUnitsSchema, createRequiredStringSchema } from '../schema-utils';

export const payrollDeductionSchema = z.object({
  deduction_type: createRequiredStringSchema('Deduction type'),
  deduction_category: z.enum(['pre_tax', 'post_tax']),
  rate: createRateSchema(),
  units: createUnitsSchema(1).pipe(
    z.number().refine((val) => val <= 10, {
      message: 'Units must be between 1 and 10',
    })
  ),
});

export type PayrollDeductionFormSchema = z.infer<typeof payrollDeductionSchema>;
