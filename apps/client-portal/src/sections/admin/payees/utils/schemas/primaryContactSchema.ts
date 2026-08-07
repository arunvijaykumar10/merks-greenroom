import _ from 'lodash';
import { z } from 'zod';

import { createNameSchema } from './nameSchema';
import { createEmailSchema } from './emailSchema';

export type PrimaryContactRequiredField = 'first_name' | 'last_name' | 'email' | 'phone' | 'title';

export const createPrimaryContactSchema = (options?: {
  requiredFields?: PrimaryContactRequiredField[];
}) => {
  const requiredFields = options?.requiredFields || [];

  return z
    .object({
      first_name: createNameSchema('First name', _.includes(requiredFields, 'first_name')),
      last_name: createNameSchema('Last name', _.includes(requiredFields, 'last_name')),
      email: createEmailSchema({ isRequired: _.includes(requiredFields, 'email') }),
    })
    .optional();
};

export type PrimaryContactFormData = z.infer<ReturnType<typeof createPrimaryContactSchema>>;
