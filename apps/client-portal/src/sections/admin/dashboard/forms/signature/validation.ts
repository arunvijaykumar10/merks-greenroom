import _ from 'lodash';
import { z } from 'zod';

import { validateRequired, addValidationIssue } from 'src/utils/form-validations';

const addIssueIfMissing = (ctx: z.RefinementCtx, value: any, fieldName: string, path: string[]) => {
  const error = validateRequired({ value, label: fieldName });
  if (error) {
    addValidationIssue(ctx, path, error);
  }
};

export const signatureSchema = z
  .object({
    signature_policy: z.enum(['single', 'double']),
    primary_signature: z.any().optional(),
    secondary_signature_type: z.string().nullable().optional(),
    secondary_signature: z.any().optional(),
    check_delivery_preference: z
      .union([z.boolean(), z.string(), z.null()])
      .optional()
      .transform((val) => {
        if (val === null || val === undefined || val === '') {
          return '';
        }
        if (typeof val === 'string') {
          return val;
        }
        return String(val);
      }),
    check_start_number: z
      .union([z.string(), z.number()])
      .refine((val) => !val || _.isFinite(_.toNumber(val)), {
        message: 'Check Number must be a number',
      })
      .refine((val) => !val || _.toNumber(val) !== 0, {
        message: 'Check Number cannot be zero',
      })
      .refine(
        (val) => {
          if (!val) return true;
          const numStr = String(val);
          return numStr.length >= 4 && numStr.length <= 6;
        },
        {
          message: 'Check Number must be between 4-6 digits',
        }
      ),
  })
  .superRefine((data, ctx) => {
    if (data.signature_policy && data.primary_signature) {
      if (data.signature_policy === 'single') {
        addIssueIfMissing(ctx, data.primary_signature, 'Primary Signature', ['primary_signature']);
      }
      if (data.signature_policy === 'double') {
        addIssueIfMissing(ctx, data.primary_signature, 'Primary Signature', ['primary_signature']);
        if (data.secondary_signature && !data.secondary_signature_type) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            message: 'Secondary Signature Type is required',
            path: ['secondary_signature_type'],
          });
        }
        if (data.secondary_signature_type) {
          addIssueIfMissing(ctx, data.secondary_signature, 'Secondary Signature', [
            'secondary_signature',
          ]);
        }
      }
    }
  });

export type SignatureFormData = z.infer<typeof signatureSchema>;
