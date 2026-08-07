import { z } from 'zod';

import { createJobDatesSchema } from './jobDatesSchema';
import { createChildTrustSchema } from './childTrustSchema';
import { createUserProfileSchema } from './userProfileSchema';
import { createWorkLocationSchema } from './workLocationSchema';
import { createBusinessProfileSchema } from './businessProfileSchema';

export const createBasicInformationSchema = (options?: {
  requirePersonalInfo?: boolean;
  requireBusinessInfo?: boolean;
}) =>
  z
    .object({
      payee_type: z.enum(['employee', 'loanout', 'vendor', 'contractor']).refine((val) => !!val, {
        message: 'Payee type is required',
      }),
      profile_type: z.enum(['individual', 'entity']).optional(),
      personal_info: options?.requirePersonalInfo
        ? createUserProfileSchema({ requiredFields: ['first_name', 'last_name', 'email'] })
        : createUserProfileSchema().optional(),
      business_info: options?.requireBusinessInfo
        ? createBusinessProfileSchema({
            requiredFields: [
              'entity_name',
              'entity_email',
              'primary_contact_first_name',
              'primary_contact_last_name',
              'primary_contact_email',
            ],
          })
        : createBusinessProfileSchema().optional(),
      work_location: createWorkLocationSchema({ isRequired: false }).optional(),
      job_dates: createJobDatesSchema().optional(),
      child_trust: createChildTrustSchema().optional(),
    })
    .superRefine((data, ctx) => {
      if (data.payee_type === 'vendor' || data.payee_type === 'contractor') {
        ctx.addIssue({
          path: ['profile_type'],
          code: z.ZodIssueCode.custom,
          message: 'Profile type is required',
        });
      }
    });

export type BasicInformationFormData = z.infer<ReturnType<typeof createBasicInformationSchema>>;
