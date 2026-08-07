import { z } from 'zod';

import { validateRequired, createFieldValidation } from 'src/utils/form-validations';

import userCreationSchema from 'src/sections/super-admin/users/form/userCreationSchema';

export const inviteAdminSchema = userCreationSchema
  .pick({
    first_name: true,
    last_name: true,
    email: true,
  })
  .extend({
    role: z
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
  });

export type InviteAdminFormData = z.infer<typeof inviteAdminSchema>;
