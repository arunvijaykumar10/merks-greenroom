type EntityType = 'employee' | 'contractor' | 'vendor' | 'loanout';

export const validateSSNInput = (value: string): string => {
  if (!value) return '';

  const cleaned = value
    .split('')
    .filter((char) => /\d/.test(char))
    .join('')
    .slice(0, 9);

  if (cleaned.length >= 6) {
    return `${cleaned.slice(0, 3)}-${cleaned.slice(3, 5)}-${cleaned.slice(5, 9)}`;
  } else if (cleaned.length >= 4) {
    return `${cleaned.slice(0, 3)}-${cleaned.slice(3)}`;
  } else if (cleaned.length >= 1) {
    return cleaned;
  }

  return cleaned;
};

export const getSSNInputProps = () => ({
  inputProps: {
    inputMode: 'numeric' as const,
    pattern: '[0-9]*',
    maxLength: 11,
  },
  onInput: (e: React.FormEvent<HTMLInputElement>) => {
    const target = e.target as HTMLInputElement;
    const validated = validateSSNInput(target.value);
    if (target.value !== validated) {
      target.value = validated;
    }
  },
});

const INVALID_SSN_PATTERNS = new Set([
  '123456789',
  '987654321',
  '111111111',
  '222222222',
  '333333333',
  '444444444',
  '555555555',
  '666666666',
  '777777777',
  '888888888',
  '999999999',
]);

const isValidITIN = (digits: string): boolean => {
  const middle = Number.parseInt(digits.slice(3, 5), 10);
  return (
    (middle >= 50 && middle <= 65) ||
    (middle >= 70 && middle <= 88) ||
    (middle >= 90 && middle <= 92) ||
    (middle >= 94 && middle <= 99)
  );
};

export const validateSSN = ({
  value,
  label,
  isRequired = false,
  entityType,
}: {
  value: string | null | undefined;
  label: string;
  isRequired?: boolean;
  entityType?: EntityType;
}): string | null => {
  if (!value?.trim()) {
    return isRequired ? `${label} is required` : null;
  }

  if (!/^\d{3}-\d{2}-\d{4}$/.test(value)) {
    return `${label} must be in format XXX-XX-XXXX`;
  }

  const cleaned = value
    .split('')
    .filter((char) => /\d/.test(char))
    .join('');
  // For contractors and vendors, require ITIN format
  if ((entityType === 'contractor' || entityType === 'vendor') && !isValidITIN(cleaned)) {
    return `${label} must be a valid ITIN for ${entityType}s`;
  }

  // Check for invalid area numbers (first 3 digits)
  // Cannot start with 9, 666, or 000 (except for ITIN which starts with 9)
  const areaNumber = cleaned.slice(0, 3);
  if (
    areaNumber === '000' ||
    areaNumber === '666' ||
    (areaNumber.startsWith('9') && (entityType === 'employee' || !isValidITIN(cleaned)))
  ) {
    return `${label} cannot start with 9, 666, or 000`;
  }

  // Group number (middle 2 digits) cannot be 00
  const groupNumber = cleaned.slice(3, 5);
  if (groupNumber === '00') {
    return `${label} contains invalid group number`;
  }

  // Serial number (last 4 digits) cannot be 0000
  const serialNumber = cleaned.slice(5, 9);
  if (serialNumber === '0000') {
    return `${label} contains invalid serial number`;
  }

  // Check for common invalid patterns
  if (INVALID_SSN_PATTERNS.has(cleaned)) {
    return `${label} is not a valid SSN`;
  }

  return null;
};

export const validateSSNAsync = async ({
  value,
  label,
  isRequired = false,
  validateSsnMutation,
  companyId,
  entityType,
}: {
  value: string | null | undefined;
  label: string;
  isRequired?: boolean;
  validateSsnMutation: (params: {
    ssn: string;
    companyId?: number;
    entityType?: EntityType;
  }) => Promise<{ data?: { valid: boolean; error?: string } }>;
  companyId?: number;
  entityType?: EntityType;
}): Promise<string | null> => {
  const syncError = validateSSN({ value, label, isRequired });
  if (syncError) return syncError;

  if (value?.trim()) {
    try {
      const result = await validateSsnMutation({
        ssn: value.trim(),
        companyId,
        entityType,
      });
      if (result.data && !result.data.valid) {
        return result.data.error || `${label} already exists in the system`;
      }
    } catch (error) {
      console.error('SSN validation API error:', error);
    }
  }

  return null;
};

export const validateEmployeeSSN = (params: Parameters<typeof validateSSN>[0]) =>
  validateSSN(params);

export const validateContractorSSN = (
  params: Omit<Parameters<typeof validateSSN>[0], 'entityType'>
) => validateSSN({ ...params, entityType: 'contractor' });

export const validateVendorSSN = (params: Parameters<typeof validateSSN>[0]) => validateSSN(params);

export const validateLoanoutSSN = (params: Parameters<typeof validateSSN>[0]) =>
  validateSSN(params);
