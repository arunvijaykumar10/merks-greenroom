import _ from 'lodash';
import { z } from 'zod';

import { validateAmount, validateNumericCode } from 'src/utils/form-validations';
import { optionalString, optionalSelectOrString } from 'src/utils/form-validations/schemas';

export const createW9Schema = () =>
  z
    .object({
      ven_or_cont_name: optionalString.superRefine(
        (val: string | null | undefined, ctx: z.RefinementCtx) => {
          if (val && val.length > 100) {
            ctx.addIssue({
              code: z.ZodIssueCode.custom,
              message: 'Name must be 100 characters or less',
            });
          }
        }
      ),

      federal_tax_classification: optionalSelectOrString,

      exempt_payee_code: optionalString.superRefine(
        (val: string | null | undefined, ctx: z.RefinementCtx) => {
          if (val && val.length > 10) {
            ctx.addIssue({
              code: z.ZodIssueCode.custom,
              message: 'Exempt payee code must be 10 characters or less',
            });
          }
        }
      ),

      fatca_exemption_code: optionalString.superRefine(
        (val: string | null | undefined, ctx: z.RefinementCtx) => {
          if (val && val.length > 10) {
            ctx.addIssue({
              code: z.ZodIssueCode.custom,
              message: 'FATCA exemption code must be 10 characters or less',
            });
          }
        }
      ),
    })
    .nullable()
    .optional();

export const createFederalSchema = () =>
  z
    .object({
      filingStatus: optionalSelectOrString,

      multi_jobs: optionalString,

      dependentCredits: optionalString.superRefine(
        (val: string | null | undefined, ctx: z.RefinementCtx) => {
          if (val && !_.isEmpty(val)) {
            const validation = validateAmount({ value: val, label: 'Dependent credits' });
            if (validation) {
              ctx.addIssue({
                code: z.ZodIssueCode.custom,
                message: validation,
              });
            }
          }
        }
      ),

      otherIncome: optionalString.superRefine(
        (val: string | null | undefined, ctx: z.RefinementCtx) => {
          if (val && !_.isEmpty(val)) {
            const validation = validateAmount({ value: val, label: 'Other income' });
            if (validation) {
              ctx.addIssue({
                code: z.ZodIssueCode.custom,
                message: validation,
              });
            }
          }
        }
      ),

      deductions: optionalString.superRefine(
        (val: string | null | undefined, ctx: z.RefinementCtx) => {
          if (val && !_.isEmpty(val)) {
            const validation = validateAmount({ value: val, label: 'Deductions' });
            if (validation) {
              ctx.addIssue({
                code: z.ZodIssueCode.custom,
                message: validation,
              });
            }
          }
        }
      ),

      extraWithholding: optionalString.superRefine(
        (val: string | null | undefined, ctx: z.RefinementCtx) => {
          if (val && !_.isEmpty(val)) {
            const validation = validateAmount({ value: val, label: 'Extra withholding' });
            if (validation) {
              ctx.addIssue({
                code: z.ZodIssueCode.custom,
                message: validation,
              });
            }
          }
        }
      ),
    })
    .nullable()
    .optional();

export const createNyStateSchema = () =>
  z
    .object({
      filingStatus: optionalSelectOrString,

      withholdingAllowance: optionalString.superRefine(
        (val: string | null | undefined, ctx: z.RefinementCtx) => {
          if (val && !_.isEmpty(val)) {
            const validation = validateNumericCode({ value: val, label: 'Withholding allowance' });
            if (validation) {
              ctx.addIssue({
                code: z.ZodIssueCode.custom,
                message: validation,
              });
            }
          }
        }
      ),

      additionalWithholding: optionalString.superRefine(
        (val: string | null | undefined, ctx: z.RefinementCtx) => {
          if (val && !_.isEmpty(val)) {
            const validation = validateAmount({ value: val, label: 'Additional withholding' });
            if (validation) {
              ctx.addIssue({
                code: z.ZodIssueCode.custom,
                message: validation,
              });
            }
          }
        }
      ),

      nycWithholdingAllowance: optionalString.superRefine(
        (val: string | null | undefined, ctx: z.RefinementCtx) => {
          if (val && !_.isEmpty(val)) {
            const validation = validateNumericCode({
              value: val,
              label: 'NYC withholding allowance',
            });
            if (validation) {
              ctx.addIssue({
                code: z.ZodIssueCode.custom,
                message: validation,
              });
            }
          }
        }
      ),

      nycAdditionalWithholding: optionalString.superRefine(
        (val: string | null | undefined, ctx: z.RefinementCtx) => {
          if (val && !_.isEmpty(val)) {
            const validation = validateAmount({ value: val, label: 'NYC additional withholding' });
            if (validation) {
              ctx.addIssue({
                code: z.ZodIssueCode.custom,
                message: validation,
              });
            }
          }
        }
      ),
    })
    .nullable()
    .optional();

export const createResidentialSchema = () =>
  z
    .object({
      state: optionalSelectOrString,

      ct: z
        .object({
          withholdingCode: optionalSelectOrString,

          additionalAmount: optionalString.superRefine(
            (val: string | null | undefined, ctx: z.RefinementCtx) => {
              if (val && !_.isEmpty(val)) {
                const validation = validateAmount({ value: val, label: 'Additional amount' });
                if (validation) {
                  ctx.addIssue({
                    code: z.ZodIssueCode.custom,
                    message: validation,
                  });
                }
              }
            }
          ),

          reducedAmount: optionalString.superRefine(
            (val: string | null | undefined, ctx: z.RefinementCtx) => {
              if (val && !_.isEmpty(val)) {
                const validation = validateAmount({ value: val, label: 'Reduced amount' });
                if (validation) {
                  ctx.addIssue({
                    code: z.ZodIssueCode.custom,
                    message: validation,
                  });
                }
              }
            }
          ),
        })
        .nullable()
        .optional(),

      nj: z
        .object({
          filingStatus: optionalSelectOrString,

          withholdingCode: optionalSelectOrString,

          allowances: optionalString.superRefine(
            (val: string | null | undefined, ctx: z.RefinementCtx) => {
              if (val && !_.isEmpty(val)) {
                const validation = validateNumericCode({ value: val, label: 'Allowances' });
                if (validation) {
                  ctx.addIssue({
                    code: z.ZodIssueCode.custom,
                    message: validation,
                  });
                }
              }
            }
          ),

          additionalAmount: optionalString.superRefine(
            (val: string | null | undefined, ctx: z.RefinementCtx) => {
              if (val && !_.isEmpty(val)) {
                const validation = validateAmount({ value: val, label: 'Additional amount' });
                if (validation) {
                  ctx.addIssue({
                    code: z.ZodIssueCode.custom,
                    message: validation,
                  });
                }
              }
            }
          ),
        })
        .nullable()
        .optional(),
    })
    .nullable()
    .optional();

export const createTaxElectionSchema = () =>
  z.object({
    w9: createW9Schema(),
    federal: createFederalSchema(),
    nyState: createNyStateSchema(),
    residential: createResidentialSchema(),
  });

export type TaxElectionFormData = z.infer<ReturnType<typeof createTaxElectionSchema>>;

export type W9FormData = z.infer<ReturnType<typeof createW9Schema>>;

export type FederalFormData = z.infer<ReturnType<typeof createFederalSchema>>;

export type NyStateFormData = z.infer<ReturnType<typeof createNyStateSchema>>;

export type ResidentialFormData = z.infer<ReturnType<typeof createResidentialSchema>>;
