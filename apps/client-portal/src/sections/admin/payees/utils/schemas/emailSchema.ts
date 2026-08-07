import { z } from 'zod';

import { optionalString } from 'src/utils/form-validations/schemas';
import { validateEmail } from 'src/utils/form-validations/emailValidation';

export const createEmailSchema = (options?: { isRequired?: boolean }) => {
  const isRequired = options?.isRequired || false;

  return optionalString.superRefine((val, ctx) => {
    const validation = validateEmail({
      value: val,
      label: 'Email',
      isRequired,
    });
    if (validation) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: validation,
      });
    }
  });
};

export type EmailSchemaType = z.infer<ReturnType<typeof createEmailSchema>>;
