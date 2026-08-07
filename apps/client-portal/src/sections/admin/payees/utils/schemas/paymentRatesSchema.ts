import _ from 'lodash';
import { z } from 'zod';

import { fCurrency } from 'src/utils/format-number';
import { validateAmount } from 'src/utils/form-validations';
import { selectOrStringTransform } from 'src/utils/form-validations/selectTransform';
import { optionalString, optionalNumberOrString } from 'src/utils/form-validations/schemas';

import { store } from 'src/redux/store';

const periodField = selectOrStringTransform;
const costCodeField = selectOrStringTransform;
const earningCodeField = selectOrStringTransform;

export const createPaymentRateSchema = () =>
  z
    .object({
      amount: optionalNumberOrString,
      period: periodField,
      cost_code: costCodeField,
      earning_code: earningCodeField,
      minAmount: optionalNumberOrString,
      classification: optionalString,
    })
    .superRefine((data, ctx) => {
      const hasClassCodes = store.getState().app.company?.has_class_codes;

      const amountError = validateAmount({
        value: data.amount ? _.toString(data.amount) : undefined,
        label: 'Amount',
        isRequired: true,
      });

      if (amountError) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: amountError,
          path: ['amount'],
        });
      }

      if (
        data.amount &&
        data.minAmount &&
        _.toNumber(data.minAmount) > 0 &&
        _.toNumber(data.amount) < _.toNumber(data.minAmount)
      ) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: `Amount cannot be less than union minimum (${fCurrency(data.minAmount)})`,
          path: ['amount'],
        });
      }

      if (_.isEmpty(data.period)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: 'Period is required',
          path: ['period'],
        });
      }

      if (hasClassCodes && _.isEmpty(data.cost_code)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: 'Cost code is required',
          path: ['cost_code'],
        });
      }

      if (_.isEmpty(data.earning_code)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: 'Earning code is required',
          path: ['earning_code'],
        });
      }

      if (data.minAmount && _.toNumber(data.minAmount) < 0) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: 'Minimum amount cannot be negative',
          path: ['minAmount'],
        });
      }
    });

export const createPaymentRatesSchema = () =>
  z.array(createPaymentRateSchema()).nullable().optional();

export type PaymentRateFormData = z.infer<ReturnType<typeof createPaymentRateSchema>>;
export type PaymentRatesFormData = z.infer<ReturnType<typeof createPaymentRatesSchema>>;
