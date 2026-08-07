import _ from 'lodash';
import { z } from 'zod';

import { optionalBooleanSchema, optionalNumberOrString } from 'src/utils/form-validations/schemas';

export type BenefitsRequiredField = 'opt_in_401k' | 'opt_in_401k_percentage' | 'min_value';

export const createBenefitsSchema = (options?: { requiredFields?: BenefitsRequiredField[] }) => {
  const requiredFields = options?.requiredFields || [];

  return z
    .object({
      opt_in_401k: optionalBooleanSchema.refine(
        (val) => {
          if (_.includes(requiredFields, 'opt_in_401k') && _.isNull(val)) return false;
          return true;
        },
        { message: '401k election is required' }
      ),

      opt_in_401k_percentage: optionalNumberOrString,

      opt_in_401k_min: optionalNumberOrString.superRefine((val, ctx) => {
        if (val && _.toNumber(val) < 0) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            message: 'Minimum value cannot be negative',
          });
        }
      }),
    })
    .superRefine((data, ctx) => {
      const optIn = data.opt_in_401k;
      const percentage = data.opt_in_401k_percentage;
      const minValue = data.opt_in_401k_min;

      if (optIn && percentage && (_.toNumber(percentage) < 0 || _.toNumber(percentage) > 100)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: '401k percentage must be between 0 and 100',
          path: ['opt_in_401k_percentage'],
        });
      }

      if (percentage && minValue && _.toNumber(percentage) < _.toNumber(minValue)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: `401k percentage cannot be less than minimum value (${minValue}%)`,
          path: ['opt_in_401k_percentage'],
        });
      }

      if (!percentage && minValue) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: `401k percentage is required`,
          path: ['opt_in_401k_percentage'],
        });
      }
    })
    .optional();
};

export type BenefitsFormData = z.infer<ReturnType<typeof createBenefitsSchema>>;
