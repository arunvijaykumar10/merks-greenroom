import { z } from 'zod';

import {
  createAmountSchema,
  createCostCodeSchema,
  createRequiredStringSchema,
} from '../schema-utils';

export const createPayrollAllowanceSchema = () =>
  z.object({
    allowance_type: createRequiredStringSchema('Allowance type'),
    amount: createAmountSchema(),
    cost_code: createCostCodeSchema(),
  });

export type PayrollAllowanceFormSchema = z.infer<ReturnType<typeof createPayrollAllowanceSchema>>;
