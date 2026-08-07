import _ from 'lodash';
import { z } from 'zod';

import { optionalString } from 'src/utils/form-validations/schemas';
import { validateName } from 'src/utils/form-validations/nameValidation';
import {
  selectOrStringTransform,
  selectOrNumberTransform,
} from 'src/utils/form-validations/selectTransform';

export type UnionRequiredField =
  | 'job_title'
  | 'role_name'
  | 'department'
  | 'union_status'
  | 'union_name';

export const createUnionSchema = (options?: { requiredFields?: UnionRequiredField[] }) => {
  const requiredFields = options?.requiredFields || [];

  return z
    .object({
      job_title: selectOrNumberTransform.refine(
        (val) => {
          if (_.includes(requiredFields, 'job_title') && _.isEmpty(val)) return false;
          return true;
        },
        { message: 'Job title is required' }
      ),

      role_name: optionalString.superRefine((val, ctx) => {
        const validation = validateName({
          value: val,
          label: 'Role name',
          isRequired: _.includes(requiredFields, 'role_name'),
          allowDigits: true,
        });
        if (validation) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            message: validation,
          });
        }
      }),

      department: selectOrStringTransform.refine(
        (val) => {
          if (_.includes(requiredFields, 'department') && _.isEmpty(val)) return false;
          return true;
        },
        { message: 'Department is required' }
      ),

      union_status: selectOrStringTransform.refine(
        (val) => {
          if (_.includes(requiredFields, 'union_status') && _.isEmpty(val)) return false;
          return true;
        },
        { message: 'Union status is required' }
      ),

      union_name: selectOrNumberTransform.refine(
        (val) => {
          if (_.includes(requiredFields, 'union_name') && _.isEmpty(val)) return false;
          return true;
        },
        { message: 'Union name is required' }
      ),
    })
    .optional();
};

export type UnionFormData = z.infer<ReturnType<typeof createUnionSchema>>;
