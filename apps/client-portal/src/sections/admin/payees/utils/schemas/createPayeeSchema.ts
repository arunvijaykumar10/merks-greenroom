import { z } from 'zod';

import { createTaxElectionSchema } from './taxSchema';
import { createPaymentSchema } from './paymentSchema';
import { createJobDatesSchema } from './jobDatesSchema';
import { createChildTrustSchema } from './childTrustSchema';
import { createUserProfileSchema } from './userProfileSchema';
import { createWorkLocationSchema } from './workLocationSchema';
import { createBusinessProfileSchema } from './businessProfileSchema';

export const createPayeeFormSchema = () =>
  z.object({
    // Payee type selection
    payee_type: z.enum(['employee', 'loanout', 'vendor', 'contractor']),
    profile_type: z.enum(['individual', 'entity']).optional(),

    // Basic Information
    personal_info: createUserProfileSchema({
      requiredFields: ['first_name', 'last_name', 'email'],
    }).optional(),
    business_info: createBusinessProfileSchema({
      requiredFields: ['entity_name', 'entity_email'],
    }).optional(),
    work_location: createWorkLocationSchema({ isRequired: false }).optional(),
    job_dates: createJobDatesSchema().optional(),
    child_trust: createChildTrustSchema().optional(),

    // Tax Information
    tax_profile: createTaxElectionSchema().optional(),

    // Payment Details
    payment_config: createPaymentSchema().optional(),
  });

export type CreatePayeeFormData = z.infer<ReturnType<typeof createPayeeFormSchema>>;
