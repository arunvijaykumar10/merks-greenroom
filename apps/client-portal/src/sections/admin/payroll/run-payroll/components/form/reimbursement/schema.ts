import { z } from 'zod';

import {
  createAmountSchema,
  createCostCodeSchema,
  createRequiredStringSchema,
} from '../schema-utils';

export const createPayrollReimbursementSchema = () =>
  z.object({
    reimbursement_type: createRequiredStringSchema('Reimbursement type'),
    amount: createAmountSchema(),
    description: z.string().optional(),
    receipt: createRequiredStringSchema('Receipt').nullable(),
    cost_code: createCostCodeSchema(),
  });

export type PayrollReimbursementFormSchema = z.infer<
  ReturnType<typeof createPayrollReimbursementSchema>
>;
