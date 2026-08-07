import { z } from 'zod';

import { optionalSelectOrString } from 'src/utils/form-validations/schemas';
import {
  validateName,
  validateFEIN,
  validateEmail,
  validateMatch,
  validatePassword,
  validateRequired,
  addValidationIssue,
  createFieldValidation,
} from 'src/utils/form-validations';

export const registrationSchema = z
  .object({
    entity_name: z.string().superRefine(
      createFieldValidation((val) =>
        validateName({
          value: val,
          label: 'Entity name',
          isRequired: true,
          allowDigits: true,
        })
      )
    ),
    entity_type: z
      .string()
      .superRefine(
        createFieldValidation((val) => validateRequired({ value: val, label: 'Entity Type' }))
      ),
    entity_sub_type: optionalSelectOrString,
    roles: z
      .union([
        z.object({
          id: z.number(),
          label: z.string(),
          value: z.number(),
        }),
        z.string(),
      ])
      .nullable()
      .superRefine(
        createFieldValidation((val) => validateRequired({ value: val, label: 'Role/Title' }))
      ),
    first_name: z
      .string()
      .superRefine(
        createFieldValidation((val) =>
          validateName({ value: val, label: 'First name', isRequired: true })
        )
      ),
    last_name: z.string().superRefine(
      createFieldValidation((val) =>
        validateName({
          value: val,
          label: 'Last name',
          isRequired: true,
        })
      )
    ),
    fein: z.string().superRefine((val, ctx) => {
      const error = validateFEIN({ value: val, label: 'FEIN', isRequired: true });
      if (error) {
        ctx.addIssue({
          code: 'custom',
          message: error,
        });
      }
    }),
    email_address: z
      .string()
      .superRefine(
        createFieldValidation((val) =>
          validateEmail({ value: val, label: 'Email address', isRequired: true })
        )
      ),
    password: z
      .string()
      .superRefine(
        createFieldValidation((val) =>
          validatePassword({ value: val, label: 'Password', isRequired: true })
        )
      ),
    confirm_password: z.string(),
    terms_and_conditions: z
      .union([z.boolean(), z.string()])
      .transform((val) => val === true || val === 'true')
      .superRefine((val, ctx) => {
        if (!val) {
          ctx.addIssue({
            code: 'custom',
            message: 'You must accept the Terms and Conditions',
          });
        }
      }),
    privacy_policy: z
      .union([z.boolean(), z.string()])
      .transform((val) => val === true || val === 'true')
      .superRefine((val, ctx) => {
        if (!val) {
          ctx.addIssue({
            code: 'custom',
            message: 'You must accept the Privacy Policy',
          });
        }
      }),
  })
  .superRefine((data, ctx) => {
    if (data.password && data.confirm_password) {
      const matchError = validateMatch({
        value1: data.password,
        value2: data.confirm_password,
        label: 'Passwords',
      });
      if (matchError) {
        addValidationIssue(ctx, ['confirm_password'], matchError);
      }
    }

    if (data.password && !data.confirm_password) {
      addValidationIssue(ctx, ['confirm_password'], 'Confirm password is required');
    }
    if (data.entity_type === 'Limited Liability Company' && !data.entity_sub_type) {
      ctx.addIssue({
        path: ['entity_sub_type'],
        code: 'custom',
        message: 'LLC tax classification is required',
      });
    }
  });
