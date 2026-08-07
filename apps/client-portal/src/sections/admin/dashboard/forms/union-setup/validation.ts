import _ from 'lodash';
import { z } from 'zod';
import dayjs from 'dayjs';

import {
  unionStatusSchema,
  aeaEmployerIdSchema,
  aeaProductionTitleSchema,
} from 'src/utils/form-validations';

import { createEmailSchema } from 'src/sections/admin/payees/utils';

const effectiveDateSchema = z.string().refine(
  (val) => {
    if (!val || val === 'incomplete' || val === 'invalid') return false;
    const date = dayjs(val);
    return date.isValid() && date.day() === 1;
  },
  { message: 'Effective date must be a Monday' }
);

export const unionSetupSchema = z
  .object({
    unionStatus: unionStatusSchema,
    _tempUnionSelect: z.string().optional(),
    _selectedUnions: z.array(z.string()).optional(),
    unions: z
      .record(
        z.string(),
        z.object({
          agreementType: z.string().nullable().optional(),
          agreementTypeConfiguration: z
            .object({
              employerId: aeaEmployerIdSchema,
              productionTitle: aeaProductionTitleSchema,
              businessRep: createEmailSchema(),
            })
            .optional(),
          agreementmentTypeLevel: z.string().nullable().optional(),
        })
      )
      .optional(),
    effectiveDate: effectiveDateSchema.optional(),
    deleted_unions: z.array(z.number()).optional(),
  })
  .superRefine((data, ctx) => {
    if (data.unionStatus === 'union' && _.isEmpty(data.unions)) {
      ctx.addIssue({
        path: ['_tempUnionSelect'],
        message: 'At least one union must be selected',
        code: z.ZodIssueCode.custom,
      });
    }
  });

export type UnionSetupSchema = z.infer<typeof unionSetupSchema>;
