import _ from 'lodash';
import { z } from 'zod';

import { optionalNumber, optionalString } from 'src/utils/form-validations/schemas';

export const createWorkLocationSchema = (options?: { isRequired?: boolean }) => {
  const isRequired = options?.isRequired || false;

  return z
    .union([
      z.object({
        id: optionalNumber,
        label: optionalString,
        value: optionalNumber,
      }),
      z.number(),
    ])
    .refine(
      (data) => {
        if (isRequired && !data) return false;
        if (_.isObject(data) && !data?.value) return false;
        return true;
      },
      { message: 'Work location is required' }
    )
    .transform((workLocation) => (_.isObject(workLocation) ? workLocation.value : workLocation))
    .nullable()
    .optional();
};

export type WorkLocationFormData = z.infer<ReturnType<typeof createWorkLocationSchema>>;
