import { z } from 'zod';

export const costCodesSchema = z
  .object({
    is_boiler_plate_code: z.enum(['yes', 'no']),
    cost_codes_file: z.any().nullable(),
  })
  .refine(
    (data) => {
      if (data.is_boiler_plate_code === 'yes') return true;
      return data.cost_codes_file !== null;
    },
    {
      message: 'Cost codes file is required when not using boilerplate codes',
      path: ['cost_codes_file'],
    }
  )
  .refine(
    (data) => {
      const file = data.cost_codes_file;
      if (!file) return true;
      const allowedTypes = ['.csv', '.xls', '.xlsx'];
      const fileExt = '.' + file.name.split('.').pop()?.toLowerCase();
      return allowedTypes.includes(fileExt);
    },
    {
      message: 'Only CSV and Excel files are allowed',
      path: ['cost_codes_file'],
    }
  );

export type CostCodesFormData = z.infer<typeof costCodesSchema>;
