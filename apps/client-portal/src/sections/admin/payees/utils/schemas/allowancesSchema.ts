import _ from 'lodash';
import { z } from 'zod';

import { optionalNumberOrString } from 'src/utils/form-validations/schemas';
import { selectOrStringTransform } from 'src/utils/form-validations/selectTransform';

import { store } from 'src/redux/store';

const frequencyField = selectOrStringTransform;
const categoryField = selectOrStringTransform;
const costCodeField = selectOrStringTransform;

export const createAllowanceSchema = () =>
  z
    .object({
      amount: optionalNumberOrString,
      frequency: frequencyField,
      category: categoryField,
      cost_code: costCodeField,
    })
    .superRefine((data, ctx) => {
      const hasClassCodes = store.getState().app.company?.has_class_codes;

      if (_.isEmpty(data.amount)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: 'Amount is required',
          path: ['amount'],
        });
      } else if (_.toNumber(data.amount) <= 0) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: 'Amount must be greater than 0',
          path: ['amount'],
        });
      }

      if (_.isEmpty(data.frequency)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: 'Frequency is required',
          path: ['frequency'],
        });
      }

      if (_.isEmpty(data.category)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: 'Category is required',
          path: ['category'],
        });
      }

      if (hasClassCodes && _.isEmpty(data.cost_code)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: 'Cost code is required',
          path: ['cost_code'],
        });
      }
    });

export const createAllowancesSchema = () => z.array(createAllowanceSchema()).nullable().optional();

export type AllowanceFormData = z.infer<ReturnType<typeof createAllowanceSchema>>;
export type AllowancesFormData = z.infer<ReturnType<typeof createAllowancesSchema>>;
