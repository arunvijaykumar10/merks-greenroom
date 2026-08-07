import _ from 'lodash';
import { z } from 'zod';

import { optionalString } from 'src/utils/form-validations/schemas';
import { validateCity } from 'src/utils/form-validations/cityValidation';
import { validateState } from 'src/utils/form-validations/stateValidation';
import { validateAddress } from 'src/utils/form-validations/addressValidation';
import { validateZipCode } from 'src/utils/form-validations/zipCodeValidation';

export type AddressRequiredField = 'address_1' | 'city' | 'state' | 'zip_code';

export const createAddressSchema = (options?: { requiredFields?: AddressRequiredField[] }) => {
  const requiredFields = options?.requiredFields || [];

  return z
    .object({
      address_1: optionalString.superRefine((val, ctx) => {
        const validation = validateAddress({
          value: val,
          label: 'Address',
          isRequired: _.includes(requiredFields, 'address_1'),
        });
        if (validation) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            message: validation,
          });
        }
      }),

      address_2: optionalString.superRefine((val, ctx) => {
        const validation = validateAddress({
          value: val,
          label: 'Address 2',
          isRequired: false,
        });
        if (validation) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            message: validation,
          });
        }
      }),

      city: optionalString.superRefine((val, ctx) => {
        const validation = validateCity({
          value: val,
          label: 'City',
          isRequired: _.includes(requiredFields, 'city'),
        });
        if (validation) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            message: validation,
          });
        }
      }),

      state: optionalString.superRefine((val, ctx) => {
        const validation = validateState({
          value: val,
          label: 'State',
          isRequired: _.includes(requiredFields, 'state'),
        });
        if (validation) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            message: validation,
          });
        }
      }),

      zip_code: optionalString.superRefine((val, ctx) => {
        const validation = validateZipCode({
          value: val,
          label: 'Zip code',
          isRequired: _.includes(requiredFields, 'zip_code'),
        });
        if (validation) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            message: validation,
          });
        }
      }),
    })
    .optional();
};

export type AddressFormData = z.infer<ReturnType<typeof createAddressSchema>>;
