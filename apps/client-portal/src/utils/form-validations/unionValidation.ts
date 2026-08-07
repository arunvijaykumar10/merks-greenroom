import _ from 'lodash';
import { z } from 'zod';

export const validateAEARepresentative = ({
  value,
  label = 'AEA Representative',
}: {
  value: string | null | undefined;
  label?: string;
}): string | null => {
  if (!value?.trim()) return null;

  if (value.length > 100) {
    return `${label} must be 100 characters or less`;
  }
  if (_.startsWith(value, '.') || _.startsWith(value, ',')) {
    return `${label} cannot start with a period or comma`;
  }
  if (!/^[A-Za-z\s'.,]*$/.test(value)) {
    return `${label} can only contain letters, spaces, apostrophes, commas, and periods`;
  }
  if (/\.{2,}|,{2,}|'{2,}/.test(value)) {
    return `${label} cannot contain consecutive special characters`;
  }

  return null;
};

export const validateAEAProductionTitle = ({
  value,
  label = 'AEA Production Title',
}: {
  value: string | null | undefined;
  label?: string;
}): string | null => {
  if (!value?.trim()) return null;

  if (/^0+$/.test(value)) {
    return `${label} cannot be all zeros`;
  }
  if (value.length > 150) {
    return `${label} must be 150 characters or less`;
  }
  if (_.startsWith(value, '.') || _.startsWith(value, ',')) {
    return `${label} cannot start with a period or comma`;
  }
  if (!/^[A-Za-z0-9\s'.,&:-]*$/.test(value)) {
    return `${label} can only contain letters, numbers, spaces, apostrophes, commas, periods, ampersands, colons, and hyphens`;
  }
  if (/\.{2,}|,{2,}|'{2,}|&{2,}|:{2,}|-{2,}/.test(value)) {
    return `${label} cannot contain consecutive special characters`;
  }
  return null;
};

export const validateAEAEmployerId = ({
  value,
  label = 'AEA Employer ID',
}: {
  value: string | null | undefined;
  label?: string;
}): string | null => {
  if (!value?.trim()) return null;

  if (/^0+$/.test(value)) {
    return `${label} cannot be all zeros`;
  }
  if (value.length > 15) {
    return `${label} must be 15 characters or less`;
  }
  if (!/^[A-Za-z0-9-]*$/.test(value)) {
    return `${label} can only contain letters, numbers, and hyphens`;
  }
  if (value.startsWith('-')) {
    return `${label} cannot start with a hyphen`;
  }
  if (/--/.test(value)) {
    return `${label} cannot contain consecutive hyphens`;
  }

  return null;
};

// Union status validation schema
export const unionStatusSchema = z.union([
  z.enum(['union', 'non-union']),
  z.object({ label: z.enum(['Union', 'Non-Union']), value: z.enum(['union', 'non-union']) }),
]);

// Union selection schema
export const unionSelectionSchema = z
  .object({
    label: z.string(),
    value: z.string(),
  })
  .nullable()
  .optional();

// Agreement type schema
export const agreementTypeSchema = z
  .object({
    label: z.string(),
    value: z.string(),
  })
  .nullable()
  .optional();

// Musical or dramatic schema
export const musicalOrDramaticSchema = z
  .object({
    label: z.string(),
    value: z.string(),
  })
  .nullable()
  .optional();

// Tier schema
export const tierSchema = z
  .object({
    label: z.string(),
    value: z.string(),
  })
  .nullable()
  .optional();

// AEA Representative input validation
export const validateAEARepresentativeInput = (value: string): string => {
  if (!value) return '';
  return value.slice(0, 100);
};

// AEA Production Title input validation
export const validateAEAProductionTitleInput = (value: string): string => {
  if (!value) return '';
  return value.slice(0, 150);
};

export const validateAEAEmployerIdInput = (value: string): string => {
  if (!value) return '';
  return value.slice(0, 15);
};

export const aeaEmployerIdSchema = z
  .string()
  .nullable()
  .optional()
  .superRefine((val, ctx) => {
    if (val) {
      const error = validateAEAEmployerId({ value: val });
      if (error) {
        ctx.addIssue({
          code: 'custom',
          message: error,
        });
      }
    }
  });

export const aeaProductionTitleSchema = z
  .string()
  .nullable()
  .optional()
  .superRefine((val, ctx) => {
    if (val) {
      const error = validateAEAProductionTitle({ value: val });
      if (error) {
        ctx.addIssue({
          code: 'custom',
          message: error,
        });
      }
    }
  });

export const aeaBusinessRepSchema = z
  .string()
  .nullable()
  .optional()
  .superRefine((val, ctx) => {
    if (val) {
      const error = validateAEARepresentative({ value: val });
      if (error) {
        ctx.addIssue({
          code: 'custom',
          message: error,
        });
      }
    }
  });
