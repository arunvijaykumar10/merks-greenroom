import { z } from 'zod';

import {
  validateName,
  validateMatch,
  validateRequired,
  addValidationIssue,
  validateRoutingNumber,
  validateAccountNumber,
  createValidationRefine,
} from 'src/utils/form-validations';

export const bankAccountSchema = z
  .object({
    selectedBank: z.string().optional(),

    bankName: z
      .string()
      .nullable()
      .optional()
      .superRefine(
        createValidationRefine((value) =>
          validateName({
            value,
            label: 'Bank name',
            isRequired: true,
          })
        )
      ),

    routing_number_ach: z
      .union([z.string(), z.number()])
      .nullable()
      .optional()
      .superRefine(createValidationRefine(validateRoutingNumber)),

    routing_number_wire: z
      .union([z.string(), z.number()])
      .nullable()
      .optional()
      .superRefine(createValidationRefine(validateRoutingNumber)),

    accountNumber: z
      .union([z.string(), z.number()])
      .nullable()
      .optional()
      .superRefine(createValidationRefine(validateAccountNumber)),

    confirmAccountNumber: z
      .union([z.string(), z.number()])
      .nullable()
      .optional()
      .superRefine(createValidationRefine(validateAccountNumber)),

    accountType: z
      .union([z.string(), z.object({ label: z.string(), value: z.string() })])
      .nullable()
      .optional(),

    authorize: z
      .union([z.boolean(), z.string()])
      .transform((val) => {
        if (typeof val === 'string') {
          return val === 'true';
        }
        return val;
      })
      .nullable()
      .optional(),

    defaultMethod: z
      .string()
      .refine((val) => ['ach', 'wire'].includes(val), {
        message: 'Default method must be either "ach" or "wire"',
      })
      .default('ach'),
  })
  .superRefine(({ accountNumber, confirmAccountNumber }, ctx) => {
    if (accountNumber) {
      const confirmError = validateRequired({
        value: confirmAccountNumber,
        label: 'Confirm account number',
      });
      if (confirmError) {
        addValidationIssue(ctx, ['confirmAccountNumber'], confirmError);
      }
    }

    if (confirmAccountNumber) {
      const accountError = validateRequired({ value: accountNumber, label: 'Account number' });
      if (accountError) {
        addValidationIssue(ctx, ['accountNumber'], accountError);
      }
    }

    if (accountNumber && confirmAccountNumber) {
      const matchError = validateMatch({
        value1: String(accountNumber),
        value2: String(confirmAccountNumber),
        label: 'Account numbers',
      });
      if (matchError) {
        addValidationIssue(ctx, ['confirmAccountNumber'], matchError);
      }
    }
  });

export type BankAccountFormData = z.infer<typeof bankAccountSchema>;
