import _ from 'lodash';
import { z } from 'zod';

import { validateUnit, validateAmount } from 'src/utils/form-validations';

const createRateSchema = () =>
  z
    .union([z.number(), z.string()])
    .transform(Number)
    .pipe(
      z.number().superRefine((val, ctx) => {
        const validation = validateAmount({
          value: _.toString(val),
          label: 'Rate',
          isRequired: true,
          acceptNegative: true,
        });
        if (validation) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            message: validation,
          });
        }
      })
    );

const createCostCodeSchema = (has_class_codes: boolean) =>
  z
    .union([z.string(), z.object({ label: z.string(), value: z.string() })])
    .transform((val) => {
      if (typeof val === 'string') return val;
      return val.value;
    })
    .refine(
      (val) => {
        if (!has_class_codes) return true;
        return val && val.trim() !== '';
      },
      { message: 'Code is required' }
    );

const createUnitsSchema = (allowNegative = false) =>
  z
    .string()
    .min(1, 'Unit is required')
    .superRefine((val, ctx) => {
      const numVal = _.toNumber(val);
      if (!allowNegative && numVal <= 0) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: 'Unit must be greater than 0',
        });
      }
    });

export const createPayrollSalaryAdjustmentSchema = (
  currentRate?: string,
  hasClassCodes = false
) => {
  const prorateSection = z.object({
    rate: createRateSchema(),
    units: createUnitsSchema(),
    cost_code: createCostCodeSchema(hasClassCodes),
    class_code: z.string().optional(),
    prorate: z.union([z.number(), z.string()]).transform(Number),
  });

  const adjustmentSection = z.object({
    category: z.string().min(1, 'Adjustment category is required'),
    rate: createRateSchema(),
    units: createUnitsSchema(true),
    cost_code: createCostCodeSchema(hasClassCodes),
    class_code: z.string().optional(),
  });

  return z
    .object({
      adjustmentSection,
      prorateSection,
    })
    .superRefine((val, ctx) => {
      if (val.adjustmentSection.rate && val.adjustmentSection.units) {
        const total =
          _.toNumber(val.adjustmentSection.rate) * _.toNumber(val.adjustmentSection.units);

        if (total > 999999999.99) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            message: 'Total exceeds $999,999,999.99',
            path: ['adjustmentSection', 'units'],
          });
        }
        if (currentRate && _.sum([total, _.toNumber(currentRate)]) < 0) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            message: `Total cannot be less than current rate (${currentRate})`,
            path: ['adjustmentSection', 'units'],
          });
        }
      }

      const unitError = validateUnit({
        value: _.toString(val.adjustmentSection.units),
        label: 'Unit',
        isRequired: true,
        acceptNegative: val.adjustmentSection.category === '+/- Performance',
      });
      if (unitError) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: unitError,
          path: ['adjustmentSection', 'units'],
        });
      }
    });
};

export type PayrollSalaryAdjustmentFormSchema = z.infer<
  ReturnType<typeof createPayrollSalaryAdjustmentSchema>
>;
