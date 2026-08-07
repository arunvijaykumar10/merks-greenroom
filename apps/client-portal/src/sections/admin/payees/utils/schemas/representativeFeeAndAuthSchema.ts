import { z } from 'zod';

import { validatePercentage } from 'src/utils/form-validations';
import { optionalBooleanSchema } from 'src/utils/form-validations/schemas';

export const representativeFeeAndAuthSchema = () =>
  z
    .object({
      fee_rehearsal: z
        .string()
        .superRefine((val, ctx) => {
          const error = validatePercentage({
            value: val,
            label: 'Rehearsal Fee',
          });
          if (error) {
            ctx.addIssue({
              code: z.ZodIssueCode.custom,
              message: error,
            });
          }
        })
        .optional(),
      fee_performance: z
        .string()
        .superRefine((val, ctx) => {
          const error = validatePercentage({
            value: val,
            label: 'Performance Fee',
          });
          if (error) {
            ctx.addIssue({
              code: z.ZodIssueCode.custom,
              message: error,
            });
          }
        })
        .optional(),
      is_authorized: optionalBooleanSchema,
      has_check_auth: optionalBooleanSchema,
    })

    .nullable()
    .optional();
