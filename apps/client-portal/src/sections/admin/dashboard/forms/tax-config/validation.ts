import type { CompanyTaxParameters } from 'src/pages/common/companies/types';

import _ from 'lodash';
import { z } from 'zod';

import { optionalBooleanSchema } from 'src/utils/form-validations/schemas';

import { SKIP_EMPLOYER_CHECKBOXES } from 'src/sections/admin/dashboard/utils/taxParameters';

export const createTaxConfigSchema = (taxParams: CompanyTaxParameters[]) => {
  const schemaFields: Record<string, z.ZodTypeAny> = {
    allow_editing: optionalBooleanSchema,
  };
  const appliedForFields: Array<{ name: string; label: string }> = [];

  _.map(taxParams, (param) => {
    const { name, type, valid_formats, can_be_applied_for, options, label } =
      param.tax_param_details;

    if (type === 'select' && options) {
      schemaFields[name] = z
        .union([z.string(), z.object({ value: z.string(), label: z.string() })])
        .optional()
        .transform((val) => {
          if (typeof val === 'object' && val?.value) {
            return val.value;
          }
          return val;
        });
    } else if (type === 'string' && valid_formats?.length) {
      const formats = valid_formats.map((f) => f.format);

      schemaFields[name] = z
        .string()
        .optional()
        .refine(
          (val) => {
            if (!val) return true;

            return formats.some((format) => {
              const regexPattern = format
                .split('#')
                .join(String.raw`\d`)
                .split('@')
                .join('[A-Za-z]');
              const regex = new RegExp(`^${regexPattern}$`);
              return regex.test(val);
            });
          },
          {
            message: `Invalid format. Expected: ${_.join(formats, ' or ')}`,
          }
        );
    } else {
      schemaFields[name] = z.string().optional();
    }

    if (can_be_applied_for) {
      const appliedForFieldName = `${name}_applied_for`;

      if (!SKIP_EMPLOYER_CHECKBOXES.has(appliedForFieldName)) {
        schemaFields[appliedForFieldName] = optionalBooleanSchema;
        appliedForFields.push({ name, label });
      }
    }
  });

  return z.object(schemaFields).superRefine((formValues, ctx) => {
    _.map(appliedForFields, ({ name, label }) => {
      const appliedFor = formValues[`${name}_applied_for`];
      const value = formValues[name];

      if (appliedFor === false && !value) {
        ctx.addIssue({
          path: [name],
          code: z.ZodIssueCode.custom,
          message: `${label} is required when not applied.`,
        });
      }
    });
  });
};

export type TaxConfigFormData = Record<string, string | boolean>;
