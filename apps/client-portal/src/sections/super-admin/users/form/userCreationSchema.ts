import { z } from 'zod';

import { validateName } from 'src/utils/form-validations/nameValidation';
import { validateEmail } from 'src/utils/form-validations/emailValidation';
import { createFieldValidation } from 'src/utils/form-validations/zodHelpers';
import { validatePhoneNumber } from 'src/utils/form-validations/phoneValidation';

const userCreationSchema = z.object({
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
  email: z
    .string()
    .superRefine(
      createFieldValidation((val) =>
        validateEmail({ value: val, label: 'Email', isRequired: true })
      )
    ),
  phone: z
    .string()
    .optional()
    .superRefine(
      createFieldValidation((val) =>
        validatePhoneNumber({ value: val, label: 'Phone Number', isRequired: false })
      )
    ),
  is_active: z
    .union([z.boolean(), z.string().transform((val) => val === 'true')])
    .optional()
    .default(true),
});

export default userCreationSchema;

export type UserCreationSchemaType = z.infer<typeof userCreationSchema>;
