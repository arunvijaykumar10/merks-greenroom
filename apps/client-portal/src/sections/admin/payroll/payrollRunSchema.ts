import { z } from 'zod';

export const payrollRunSchema = (isReRun = false) =>
  z
    .object({
      payPeriod: z
        .object({
          id: z.string(),
          label: z.string(),
          value: z.object({ period_start: z.string(), period_end: z.string() }),
        })
        .nullable()
        .optional(),
      reRunPayPeriod: z
        .object({
          id: z.string(),
          label: z.string(),
          value: z.object({ period_start: z.string(), period_end: z.string() }),
        })
        .nullable()
        .optional(),
    })
    .superRefine((data, ctx) => {
      if (isReRun && !data.reRunPayPeriod) {
        ctx.addIssue({
          path: ['reRunPayPeriod'],
          code: z.ZodIssueCode.custom,
          message: 'Pay period is required',
        });
      } else if (!isReRun && !data.payPeriod) {
        ctx.addIssue({
          path: ['payPeriod'],
          code: 'custom',
          message: 'Pay period is required',
        });
      }
    });

export type PayrollRunFormData = z.infer<ReturnType<typeof payrollRunSchema>>;
