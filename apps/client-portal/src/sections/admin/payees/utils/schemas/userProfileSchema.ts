import _ from 'lodash';
import { z } from 'zod';

import { cleanPhoneNumber } from 'src/utils/form';
import { validateSSN } from 'src/utils/form-validations/ssnValidation';
import { validateFormDate } from 'src/utils/form-validations/dateValidation';
import { validatePhoneNumber } from 'src/utils/form-validations/phoneValidation';
import {
  optionalString,
  optionalDateOrString,
  optionalSelectOrString,
} from 'src/utils/form-validations/schemas';

import { createNameSchema } from './nameSchema';
import { createEmailSchema } from './emailSchema';
import { createAddressSchema, type AddressRequiredField } from './addressSchema';

export type UserProfileRequiredField =
  | 'first_name'
  | 'last_name'
  | 'gender'
  | 'dob'
  | 'ssn'
  | 'email'
  | 'phone_number'
  | 'address_1'
  | 'city'
  | 'state'
  | 'zip_code';

export const createUserProfileSchema = (options?: {
  requiredFields?: UserProfileRequiredField[];
  entityType?: 'employee' | 'contractor' | 'vendor' | 'loanout';
}) => {
  const requiredFields = options?.requiredFields || [];
  const entityType = options?.entityType;

  return z.object({
    first_name: createNameSchema('First name', _.includes(requiredFields, 'first_name')),
    last_name: createNameSchema('Last name', _.includes(requiredFields, 'last_name')),
    email: createEmailSchema({ isRequired: _.includes(requiredFields, 'email') }),

    gender: optionalSelectOrString
      .refine((val) => !(_.includes(requiredFields, 'gender') && _.isEmpty(val)), {
        message: 'Gender is required',
      })
      .transform((val) => (_.isObject(val) ? val.value : val)),

    dob: optionalDateOrString.superRefine((val, ctx) => {
      const validation = validateFormDate({
        date: val,
        label: 'Date of birth',
        isRequired: _.includes(requiredFields, 'dob'),
        disableFuture: true,
      });

      if (validation) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: validation,
        });
      }
    }),

    ssn: optionalString.superRefine((val, ctx) => {
      const validation = validateSSN({
        value: val,
        label: 'SSN',
        isRequired: _.includes(requiredFields, 'ssn'),
        entityType,
      });
      if (validation) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: validation,
        });
      }
    }),

    phone_number: optionalString
      .superRefine((val, ctx) => {
        const validation = validatePhoneNumber({
          value: val,
          label: 'Phone number',
          isRequired: _.includes(requiredFields, 'phone_number'),
        });
        if (validation) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            message: validation,
          });
        }
      })
      .transform((phoneNo) => cleanPhoneNumber(phoneNo)),

    address_attributes: createAddressSchema({
      requiredFields:
        _.intersection(requiredFields, ['address_1', 'city', 'state', 'zip_code']).length > 0
          ? (_.intersection(requiredFields, [
              'address_1',
              'city',
              'state',
              'zip_code',
            ]) as AddressRequiredField[])
          : undefined,
    }),
  });
};

export type UserProfileFormData = z.infer<ReturnType<typeof createUserProfileSchema>>;
