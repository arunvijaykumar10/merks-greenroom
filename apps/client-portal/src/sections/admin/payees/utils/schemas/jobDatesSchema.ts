import _ from 'lodash';
import { z } from 'zod';

import { optionalDateOrString } from 'src/utils/form-validations/schemas';
import { validateFormDate } from 'src/utils/form-validations/dateValidation';

import { store } from 'src/redux/store';

export const createJobDatesSchema = (options?: {
  requiredFields?: ['job_start_date', 'job_end_date'];
}) => {
  const requiredFields = options?.requiredFields || [];

  return z
    .object({
      job_start_date: optionalDateOrString.superRefine((val, ctx) => {
        const state = store.getState();
        const projectStartdate = state.app.company?.payroll_config?.start_date;

        const validation = validateFormDate({
          date: val,
          label: 'Job start date',
          isRequired: _.includes(requiredFields, 'job_start_date'),
          minDate: projectStartdate,
          minDateReason: 'the project start date',
        });

        if (validation) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            message: validation,
          });
        }
      }),

      job_end_date: optionalDateOrString,
    })
    .superRefine((data, ctx) => {
      const startDate = data.job_start_date;
      const endDate = data.job_end_date;

      const validation = validateFormDate({
        date: endDate,
        label: 'Job end date',
        isRequired: _.includes(requiredFields, 'job_end_date'),
        minDate: startDate,
      });

      if (validation) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: validation,
          path: ['job_end_date'],
        });
      }
    });
};

export type JobDatesFormData = z.infer<ReturnType<typeof createJobDatesSchema>>;
