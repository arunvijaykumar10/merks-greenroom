import { z } from 'zod';
import dayjs from 'dayjs';

import { validateHolidayDate } from 'src/utils/form-validations/bankHolidayValidation';
import { optionalBooleanSchema, optionalSelectOrString } from 'src/utils/form-validations/schemas';
import {
  validateCity,
  validateFEIN,
  validateAddress,
  validateZipCode,
  validateRequired,
  validateFormDate,
  validatePhoneNumber,
  createFieldValidation,
} from 'src/utils/form-validations';

export const createCompanyDetailsSchema = (isCreating: boolean) =>
  z
    .object({
      entity_name: z.string().nullable().optional(),
      entity_type: z.string().nullable().optional(),
      entity_sub_type: optionalSelectOrString,
      has_class_codes: optionalBooleanSchema,
      role: isCreating
        ? z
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
            )
        : z.string().optional(),
      fein: z
        .string()
        .nullable()
        .optional()
        .superRefine(createFieldValidation((val) => validateFEIN({ value: val, label: 'FEIN' }))),

      phone_number: z
        .union([z.string(), z.number()])
        .nullable()
        .optional()
        .superRefine(
          createFieldValidation((val) =>
            validatePhoneNumber({ value: String(val), label: 'Phone Number' })
          )
        ),
      address: z.object({
        address_1: z
          .string()
          .nullable()
          .optional()
          .superRefine(
            createFieldValidation((val) => validateAddress({ value: val, label: 'Address Line 1' }))
          ),
        address_2: z
          .string()
          .optional()
          .superRefine(
            createFieldValidation((val) => validateAddress({ value: val, label: 'Address Line 2' }))
          ),
        city: z
          .string()
          .nullable()
          .optional()
          .superRefine(createFieldValidation((val) => validateCity({ value: val, label: 'City' }))),
        state: z.string().nullable().optional(),
        zip_code: z
          .union([z.string(), z.number()])
          .nullable()
          .optional()
          .superRefine(
            createFieldValidation((val) =>
              validateZipCode({ value: String(val), label: 'ZIP Code' })
            )
          ),
      }),
      payroll_config: z.object({
        pay_frequency: z.string().optional(),
        pay_period: z.string().optional(),
        pay_schedule_start_date: z
          .any()
          .optional()
          .superRefine(async (val, ctx) => {
            if (!val) return;

            const dateError = validateFormDate({
              date: val,
              label: 'Project Start Date',
              isRequired: false,
            });
            if (dateError) {
              ctx.addIssue({ code: 'custom', message: dateError });
              return;
            }

            const day = dayjs(val).day();
            if (day === 0 || day === 6) {
              const dayName = day === 0 ? 'Sunday' : 'Saturday';
              ctx.addIssue({
                code: 'custom',
                message: `Project start date cannot be on ${dayName}`,
              });
            } else if (day < 1 || day > 5) {
              ctx.addIssue({ code: 'custom', message: 'Date must be Monday through Friday' });
            }

            try {
              const holidayError = await validateHolidayDate(val, 'Project start date');
              if (holidayError) {
                ctx.addIssue({ code: 'custom', message: holidayError });
              }
            } catch (error) {
              console.error('Holiday validation error:', error);
            }
          }),
      }),
    })
    .superRefine((data, ctx) => {
      if (!data.entity_name) {
        ctx.addIssue({
          path: ['entity_name'],
          code: 'custom',
          message: 'Entity Name is required',
        });
      }
      if (data.entity_type === 'Limited Liability Company' && !data.entity_sub_type) {
        ctx.addIssue({
          path: ['entity_sub_type'],
          code: 'custom',
          message: 'LLC tax classification is required',
        });
      }
    });

export const companyDetailsSchema = createCompanyDetailsSchema(false);
export type CompanyDetailsFormData = z.infer<typeof companyDetailsSchema>;
