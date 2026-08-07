import { z } from 'zod';

import {
  createRateSchema,
  createUnitsSchema,
  createCostCodeSchema,
  createRequiredStringSchema,
} from '../schema-utils';

export const createPayrollIncrementSchema = () =>
  z.object({
    increment_type: createRequiredStringSchema('Increment type'),
    rate: createRateSchema(),
    units: createUnitsSchema(),
    cost_code: createCostCodeSchema(),
  });

export type PayrollIncrementFormSchema = z.infer<ReturnType<typeof createPayrollIncrementSchema>>;
