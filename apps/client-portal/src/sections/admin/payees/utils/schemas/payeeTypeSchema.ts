import _ from 'lodash';
import { z } from 'zod';

import { optionalSelectOrString } from 'src/utils/form-validations/schemas';

export const createPayeeTypeSchema = (options?: {
  requiredFields?: ['payee_type', 'profile_type', 'payee_sub_type'];
}) => {
  const requiredFields = options?.requiredFields || [];

  return z.object({
    payee_type: z
      .union([z.enum(['employee', 'loanout', 'vendor_contractor']), optionalSelectOrString])
      .refine(
        (val) => {
          if (_.includes(requiredFields, 'payee_type') && _.isEmpty(val)) return false;
          return true;
        },
        { message: 'Payee type is required' }
      ),

    profile_type: z
      .union([z.enum(['individual', 'entity']), optionalSelectOrString])
      .optional()
      .refine(
        (val) => {
          if (_.includes(requiredFields, 'profile_type') && _.isEmpty(val)) return false;
          return true;
        },
        { message: 'Profile type is required' }
      ),

    payee_sub_type: z
      .union([z.enum(['vendor', 'contractor']), optionalSelectOrString])
      .optional()
      .refine(
        (val) => {
          if (_.includes(requiredFields, 'payee_sub_type') && _.isEmpty(val)) return false;
          return true;
        },
        { message: 'Payee sub type is required' }
      ),

    selectedPayee: z
      .object({ id: z.union([z.string(), z.number()]) })
      .nullable()
      .optional(),
  });
};

export type PayeeTypeFormData = z.infer<ReturnType<typeof createPayeeTypeSchema>>;
