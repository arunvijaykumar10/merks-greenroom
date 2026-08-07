import _ from 'lodash';
import { z } from 'zod';

import { validateName } from 'src/utils/form-validations/nameValidation';
import { validateRoutingNumber } from 'src/utils/form-validations/routingNumberValidation';
import { validateAccountNumber } from 'src/utils/form-validations/accountNumberValidation';
import { optionalString, optionalSelectOrString } from 'src/utils/form-validations/schemas';

import { createAddressSchema } from './addressSchema';

const createPaymentMethodSchema = () =>
  z
    .object({
      method: optionalSelectOrString.transform((val) => (_.isObject(val) ? val.value : val)),

      selectedBank: optionalString,

      bankName: optionalString.superRefine((val, ctx) => {
        if (val && !_.isEmpty(val)) {
          const validation = validateName({
            value: val,
            label: 'Bank name',
            isRequired: false,
            allowDigits: true,
          });
          if (validation) {
            ctx.addIssue({
              code: z.ZodIssueCode.custom,
              message: validation,
            });
          }
        }
      }),

      accountHolderName: optionalString.superRefine((val, ctx) => {
        if (val && !_.isEmpty(val)) {
          const validation = validateName({
            value: val,
            label: 'Account holder name',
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

      routingNumber: optionalString.superRefine((val, ctx) => {
        if (val && !_.isEmpty(val)) {
          const validation = validateRoutingNumber(val);
          if (validation) {
            ctx.addIssue({
              code: z.ZodIssueCode.custom,
              message: validation,
            });
          }
        }
      }),

      accountNumber: optionalString.superRefine((val, ctx) => {
        if (val && !_.isEmpty(val)) {
          const validation = validateAccountNumber(val);
          if (validation) {
            ctx.addIssue({
              code: z.ZodIssueCode.custom,
              message: validation,
            });
          }
        }
      }),

      confirmAccountNumber: optionalString,

      accountType: optionalSelectOrString.transform((val) => (_.isObject(val) ? val.value : val)),

      mailing: createAddressSchema().optional(),
    })
    .superRefine((data, ctx) => {
      const { accountNumber, confirmAccountNumber, method } = data;

      if (method !== 'direct_deposit') return;

      if (!accountNumber && confirmAccountNumber) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: 'Please enter your account number',
          path: ['accountNumber'],
        });
        return;
      }

      if (accountNumber && !confirmAccountNumber) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: 'Please confirm your account number',
          path: ['confirmAccountNumber'],
        });
        return;
      }

      if (accountNumber && confirmAccountNumber && accountNumber !== confirmAccountNumber) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: 'Account numbers do not match',
          path: ['confirmAccountNumber'],
        });
      }
    });

const createPaymentMethodSchemaWithValidation = () => createPaymentMethodSchema();

const createPaymentSchema = () =>
  z
    .object({
      payee: createPaymentMethodSchemaWithValidation().nullable().optional(),
      childTrust: createPaymentMethodSchemaWithValidation().nullable().optional(),
    })
    .superRefine((data, ctx) => {
      const payeeAccountNumber = data.payee?.accountNumber;
      const childTrustAccountNumber = data.childTrust?.accountNumber;

      if (
        payeeAccountNumber &&
        childTrustAccountNumber &&
        payeeAccountNumber === childTrustAccountNumber
      ) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: 'Child trust account number cannot be the same as payee account number',
          path: ['childTrust', 'accountNumber'],
        });
      }
    });

export const paymentSchema = createPaymentSchema();
export const paymentMethodSchema = createPaymentMethodSchema();

export type PaymentFormData = z.infer<typeof paymentSchema>;
export type PaymentMethodFormData = z.infer<typeof paymentMethodSchema>;

export { createPaymentSchema, createPaymentMethodSchema };
