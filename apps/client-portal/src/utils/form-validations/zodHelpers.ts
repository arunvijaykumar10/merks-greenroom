import type { z } from 'zod';

// Helper to create validation refine function
export const createValidationRefine =
  (validateFn: (val: string) => string | null) => (val: any, ctx: z.RefinementCtx) => {
    if (val) {
      const error = validateFn(String(val));
      if (error) {
        ctx.addIssue({
          code: 'custom',
          message: error,
        });
      }
    }
  };

// Helper to add validation issues
export const addValidationIssue = (ctx: z.RefinementCtx, path: string[], message: string) => {
  ctx.addIssue({
    code: 'custom',
    path,
    message,
  });
};

// Helper to create superRefine with any validation function
export const createFieldValidation =
  (validateFn: (val: any) => string | null) => (val: any, ctx: z.RefinementCtx) => {
    const error = validateFn(val);
    if (error) {
      ctx.addIssue({
        code: 'custom',
        message: error,
      });
    }
  };
