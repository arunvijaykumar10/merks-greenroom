import _ from 'lodash';
import { z } from 'zod';

import { validateName } from 'src/utils/form-validations/nameValidation';
import {
  optionalString,
  optionalBooleanSchema,
  optionalNumberOrString,
} from 'src/utils/form-validations/schemas';

export type ChildTrustRequiredField =
  | 'has_child_trust'
  | 'trust_percentage'
  | 'trust_name'
  | 'beneficiary_name';

export const createChildTrustSchema = (options?: {
  requiredFields?: ChildTrustRequiredField[];
}) => {
  const requiredFields = options?.requiredFields || [];

  return z
    .object({
      has_child_trust: optionalBooleanSchema.refine(
        (val) => {
          if (_.includes(requiredFields, 'has_child_trust') && _.isNull(val)) return false;
          return true;
        },
        { message: 'Child trust election is required' }
      ),

      trust_percentage: optionalNumberOrString.superRefine((val, ctx) => {
        if (val && (_.toNumber(val) < 15 || _.toNumber(val) > 100)) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            message: 'Trust percentage must be between 15 and 100',
          });
        }
      }),

      trust_name: optionalString,
      beneficiary_name: optionalString,
    })
    .superRefine((data, ctx) => {
      const hasTrust = data.has_child_trust;

      if (hasTrust && _.isEmpty(data.trust_percentage)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: 'Trust percentage is required',
          path: ['trust_percentage'],
        });
      }

      const trustNameValidation = validateName({
        value: data.trust_name,
        label: 'Trust name',
        isRequired: !!hasTrust && _.includes(requiredFields, 'trust_name'),
      });
      if (trustNameValidation) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: trustNameValidation,
          path: ['trust_name'],
        });
      }

      const beneficiaryNameValidation = validateName({
        value: data.beneficiary_name,
        label: 'Beneficiary name',
        isRequired: !!hasTrust && _.includes(requiredFields, 'beneficiary_name'),
      });
      if (beneficiaryNameValidation) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: beneficiaryNameValidation,
          path: ['beneficiary_name'],
        });
      }
    });
};

export type ChildTrustFormData = z.infer<ReturnType<typeof createChildTrustSchema>>;
