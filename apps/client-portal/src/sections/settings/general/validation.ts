import _ from 'lodash';
import { z } from 'zod';
import dayjs from 'dayjs';

import { optionalBooleanSchema } from 'src/utils/form-validations/schemas';
import {
  validateCity,
  validateFEIN,
  validateAddress,
  validateZipCode,
  validatePhoneNumber,
  createFieldValidation,
} from 'src/utils/form-validations';

export const generalSettingsValidationSchema = z
  .object({
    productionName: z.string().min(1, 'Production name is required'),
    productionType: z.string().min(1, 'Production type is required'),
    llcTaxClassification: z.string().optional(),
    productionStartDate: z.any().nullable().optional(),
    productionEndDate: z.any().nullable().optional(),
    fein: z
      .string()
      .min(1, 'FEIN is required')
      .superRefine(createFieldValidation((val) => validateFEIN({ value: val, label: 'FEIN' }))),
    phonenumber: z
      .string()
      .min(1, 'Phone Number is required')
      .superRefine(
        createFieldValidation((val) => validatePhoneNumber({ value: val, label: 'Phone Number' }))
      ),
    has_class_codes: optionalBooleanSchema,
    canBeChanged: z.enum(['Yes', 'No'], { required_error: 'Please select an option' }),
    address: z.object({
      address_1: z
        .string()
        .min(1, 'Address Line 1 is required *')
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
        .min(1, 'City is required *')
        .superRefine(createFieldValidation((val) => validateCity({ value: val, label: 'City' }))),
      state: z.string().min(1, 'State is required *'),
      zip_code: z
        .string()
        .min(1, 'ZIP Code is required *')
        .superRefine(
          createFieldValidation((val) => validateZipCode({ value: val, label: 'ZIP Code' }))
        ),
    }),
  })
  .refine(
    (data) => {
      // Require LLC tax classification when production type is Limited Liability Company
      if (data.productionType === 'Limited Liability Company') {
        return data.llcTaxClassification && data.llcTaxClassification.length > 0;
      }
      return true;
    },
    {
      message: 'Tax classification is required for Limited Liability Company',
      path: ['llcTaxClassification'],
    }
  )
  .refine(
    (data) => {
      if (_.isEqual(data.canBeChanged, 'Yes')) {
        return (
          _.size(String(data.address.address_1 || '')) > 0 &&
          _.size(String(data.address.city || '')) > 0 &&
          _.size(String(data.address.state || '')) > 0 &&
          _.size(String(data.address.zip_code || '')) > 0
        );
      }
      return true;
    },
    {
      message: 'Address fields are required when address can be changed',
      path: ['address'],
    }
  )
  .refine(
    (data) => {
      if (data.productionStartDate && data.productionEndDate) {
        const startDate = dayjs(data.productionStartDate);
        const endDate = dayjs(data.productionEndDate);
        return startDate.isBefore(endDate) || startDate.isSame(endDate);
      }
      return true;
    },
    {
      message: 'Production end date must be after start date',
      path: ['productionEndDate'],
    }
  );

export const editAdminSchema = z.object({
  first_name: z.string().min(1, 'First Name is required *'),
  last_name: z.string().min(1, 'Last Name is required *'),
  phone_number: z.string().min(1, 'Phone Number is required *'),
});

export type GeneralSettingsFormData = z.infer<typeof generalSettingsValidationSchema>;
