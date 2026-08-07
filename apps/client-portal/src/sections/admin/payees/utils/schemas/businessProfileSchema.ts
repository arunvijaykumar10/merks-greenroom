import _ from 'lodash';
import { z } from 'zod';

import { optionalString } from 'src/utils/form-validations/schemas';
import { validateName, validateFEIN } from 'src/utils/form-validations';

import { createEmailSchema } from './emailSchema';
import { createAddressSchema } from './addressSchema';
import { createPrimaryContactSchema } from './primaryContactSchema';

export type BusinessProfileRequiredField =
  | 'entity_name'
  | 'entity_email'
  | 'ein'
  | 'address_1'
  | 'city'
  | 'state'
  | 'zip_code'
  | 'primary_contact_first_name'
  | 'primary_contact_last_name'
  | 'primary_contact_email';

export const createBusinessProfileSchema = (options?: {
  requiredFields?: BusinessProfileRequiredField[];
}) => {
  const requiredFields = options?.requiredFields || [];

  return z.object({
    entity_name: optionalString.superRefine((val, ctx) => {
      const validation = validateName({
        value: val,
        label: 'Entity name',
        isRequired: _.includes(requiredFields, 'entity_name'),
        allowDigits: true,
      });
      if (validation) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: validation,
        });
      }
    }),

    entity_email: createEmailSchema({ isRequired: _.includes(requiredFields, 'entity_email') }),

    ein: optionalString.superRefine((val, ctx) => {
      const validation = validateFEIN({
        value: val,
        label: 'EIN',
        isRequired: _.includes(requiredFields, 'ein'),
      });
      if (validation) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: validation,
        });
      }
    }),

    primary_contact_attributes: createPrimaryContactSchema({
      requiredFields:
        _.size(
          _.intersection(requiredFields, [
            'primary_contact_first_name',
            'primary_contact_last_name',
            'primary_contact_email',
          ])
        ) > 0
          ? (_.compact([
              _.includes(requiredFields, 'primary_contact_first_name') ? 'first_name' : null,
              _.includes(requiredFields, 'primary_contact_last_name') ? 'last_name' : null,
              _.includes(requiredFields, 'primary_contact_email') ? 'email' : null,
            ]) as ['first_name', 'last_name', 'email'])
          : undefined,
    }),
    address_attributes: createAddressSchema({
      requiredFields:
        _.size(_.intersection(requiredFields, ['address_1', 'city', 'state', 'zip_code'])) > 0
          ? (_.intersection(requiredFields, ['address_1', 'city', 'state', 'zip_code']) as [
              'address_1',
              'city',
              'state',
              'zip_code',
            ])
          : undefined,
    }),
  });
};

export type BusinessProfileFormData = z.infer<ReturnType<typeof createBusinessProfileSchema>>;
