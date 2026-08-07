import { z } from 'zod';

import { optionalString } from 'src/utils/form-validations/schemas';
import { validateName } from 'src/utils/form-validations/nameValidation';

export const createNameSchema = (label: string, isRequired: boolean) =>
  optionalString.superRefine((val, ctx) => {
    const validation = validateName({
      value: val,
      label,
      isRequired,
    });
    if (validation) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: validation,
      });
    }
  });
