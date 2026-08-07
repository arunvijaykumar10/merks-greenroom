import type { PayeeTaxFormParameter } from 'src/pages/admin/payees/types';

import _ from 'lodash';
import { z } from 'zod';

import { validateAmount } from 'src/utils/form-validations';

export const buildTaxJurisdictionSchema = (
  formParameters: PayeeTaxFormParameter[]
): z.ZodSchema => {
  const profileFields: Record<string, z.ZodTypeAny> = {};

  profileFields.id = z.number().optional();

  _.each(formParameters, (field: PayeeTaxFormParameter) => {
    let fieldSchema: z.ZodTypeAny;

    switch (field.type) {
      case 'select': {
        const opts = field.options ?? [];

        if (opts.length === 2) {
          fieldSchema = z.string().optional();
        } else {
          fieldSchema = z
            .union([
              z.string(),
              z.object({
                label: z.string(),
                value: z.union([z.string(), z.number()]),
              }),
            ])
            .optional();
        }
        break;
      }

      case 'currency':
        fieldSchema = z
          .union([z.string(), z.number()])
          .superRefine((data, ctx) => {
            const amountError = validateAmount({ value: _.toString(data), label: field.label });
            if (amountError) {
              ctx.addIssue({
                code: z.ZodIssueCode.custom,
                message: amountError,
              });
            }
          })
          .optional();
        break;

      case 'number':
        fieldSchema = z.union([z.string(), z.number()]).optional();
        break;

      case 'checkbox':
        fieldSchema = z.boolean().optional();
        break;

      case 'date':
        fieldSchema = z.union([z.string(), z.date()]).optional();
        break;

      default:
        fieldSchema = z.string().optional();
    }

    profileFields[field.name] = fieldSchema;
  });

  const jurisdictionSchema: z.ZodTypeAny = z.object(profileFields);

  return jurisdictionSchema;
};

export const getRequiredSchemaForTaxFields = ({
  schema,
  requiredFields = [],
}: {
  schema: z.ZodTypeAny;
  requiredFields: PayeeTaxFormParameter[];
}) =>
  schema.superRefine((data, ctx) => {
    _.each(requiredFields, (field) => {
      let required = true;

      if (field.depends_on) {
        const dependentValue = (data as Record<string, any>)[field.depends_on.name];
        const resolvedValue = _.isObject(dependentValue)
          ? (dependentValue as { value?: string | number })?.value
          : dependentValue;

        required = resolvedValue === field.depends_on.value_matches;
      }

      if (required) {
        const value = (data as Record<string, any>)[field.name];
        const actualValue = (value as { value?: string | number })?.value ?? value;
        if (_.isNil(actualValue) || actualValue === '') {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            path: [field.name],
            message: `${field.label} is required`,
          });
        }
      }
    });
  });
