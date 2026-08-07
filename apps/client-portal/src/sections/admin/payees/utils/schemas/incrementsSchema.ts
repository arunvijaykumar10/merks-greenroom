import _ from 'lodash';
import { z } from 'zod';

import { validateAmount } from 'src/utils/form-validations';
import { optionalNumberOrString } from 'src/utils/form-validations/schemas';
import { selectOrStringTransform } from 'src/utils/form-validations/selectTransform';

const frequencyField = selectOrStringTransform;
const incrementField = selectOrStringTransform;

export const createIncrementSchema = () =>
  z
    .object({
      amount: optionalNumberOrString,
      frequency: frequencyField,
      increment: incrementField,
      minAmount: optionalNumberOrString,
    })
    .superRefine((data, ctx) => {
      const amountError = validateAmount({
        value: data.amount?.toString(),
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

      if (_.isEmpty(data.frequency)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: 'Frequency is required',
          path: ['frequency'],
        });
      }

      if (_.isEmpty(data.increment)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: 'Increment type is required',
          path: ['increment'],
        });
      }

      if (
        data.minAmount &&
        data.amount &&
        _.gt(_.toNumber(data.minAmount), _.toNumber(data.amount))
      ) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: `Amount should be greater than or equal to Minimum Amount of ${data.minAmount}`,
          path: ['amount'],
        });
      }
    });

export const createIncrementsSchema = () => z.array(createIncrementSchema()).nullable().optional();

export type IncrementFormData = z.infer<ReturnType<typeof createIncrementSchema>>;
export type IncrementsFormData = z.infer<ReturnType<typeof createIncrementsSchema>>;
