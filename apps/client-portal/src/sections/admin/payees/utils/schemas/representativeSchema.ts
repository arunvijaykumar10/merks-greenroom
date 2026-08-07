import _ from 'lodash';
import { z } from 'zod';

import { validateName, validateFEIN } from 'src/utils/form-validations';
import {
  optionalString,
  optionalBooleanSchema,
  optionalNumberOrString,
} from 'src/utils/form-validations/schemas';

import { createEmailSchema } from './emailSchema';
import { createAddressSchema } from './addressSchema';
import { createPaymentMethodSchema } from './paymentSchema';
import { createPrimaryContactSchema } from './primaryContactSchema';

const createRepresentativeSchema = () =>
  z.object({
    email: createEmailSchema({ isRequired: true }),

    agency_name: optionalString.superRefine((val, ctx) => {
      const validation = validateName({
        value: val,
        label: 'Agency name',
        isRequired: true,
        allowDigits: true,
      });
      if (validation) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: validation,
        });
      }
    }),

    ein: optionalString.superRefine((val, ctx) => {
      if (val && !_.isEmpty(val)) {
        const validation = validateFEIN({
          value: val,
          label: 'EIN',
          isRequired: false,
        });
        if (validation) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            message: validation,
          });
        }
      }
    }),

    rep_address: createAddressSchema().nullable().optional(),

    fee_rehearsal: optionalNumberOrString.superRefine((val, ctx) => {
      if (val && (_.toNumber(val) < 0 || _.toNumber(val) > 100)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: 'Fee rehearsal must be between 0 and 100',
        });
      }
    }),

    fee_performance: optionalNumberOrString.superRefine((val, ctx) => {
      if (val && (_.toNumber(val) < 0 || _.toNumber(val) > 100)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: 'Fee performance must be between 0 and 100',
        });
      }
    }),

    primary_contact_attributes: createPrimaryContactSchema({
      requiredFields: ['first_name', 'last_name', 'email'],
    })
      .nullable()
      .optional(),

    is_authorized: optionalBooleanSchema,
    has_check_auth: optionalBooleanSchema,

    w9_doc: z.string().nullable().optional(),

    representative_payment_config: createPaymentMethodSchema().nullable().optional(),
  });

export const representativeSchema = createRepresentativeSchema();

export type RepresentativeFormData = z.infer<typeof representativeSchema>;
export { createRepresentativeSchema };
