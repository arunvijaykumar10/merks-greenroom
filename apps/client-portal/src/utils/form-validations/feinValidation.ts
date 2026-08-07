export const validateFEINInput = (value: string): string => {
  if (!value) return '';

  const cleaned = value
    .split('')
    .filter((char) => /\d/.test(char))
    .join('');

  if (cleaned.startsWith('0')) {
    return '';
  }

  if (cleaned.length >= 3) {
    return `${cleaned.slice(0, 2)}-${cleaned.slice(2, 9)}`;
  } else if (cleaned.length >= 1) {
    return cleaned;
  }

  return cleaned;
};

export const getFEINInputProps = () => ({
  inputProps: {
    inputMode: 'numeric' as const,
    pattern: '[0-9]*',
    maxLength: 10,
  },
  onInput: (e: React.FormEvent<HTMLInputElement>) => {
    const target = e.target as HTMLInputElement;
    const validated = validateFEINInput(target.value);
    if (target.value !== validated) {
      target.value = validated;
    }
  },
});

export const validateFEIN = ({
  value,
  label,
  isRequired = false,
}: {
  value: string | null | undefined;
  label: string;
  isRequired?: boolean;
}): string | null => {
  if (!value?.trim()) {
    return isRequired ? `${label} is required` : null;
  }

  // If has value, validate format
  if (!/^\d{2}-\d{7}$/.test(value.trim())) {
    return `${label} must be in format XX-XXXXXXX`;
  }

  const cleaned = value
    .split('')
    .filter((char) => /\d/.test(char))
    .join('');
  if (/^0+$/.test(cleaned)) return `${label} cannot be all zeros`;
  if (cleaned.startsWith('0')) return `${label} cannot start with 0`;

  return null;
};

export const validateFEINAsync = async ({
  value,
  label,
  isRequired = false,
  validateFeinMutation,
  companyId,
}: {
  value: string | null | undefined;
  label: string;
  isRequired?: boolean;
  validateFeinMutation: (params: {
    fein: string;
    companyId?: number;
  }) => Promise<{ data?: { valid: boolean; error?: string } }>;
  companyId?: number;
}): Promise<string | null> => {
  const syncError = validateFEIN({ value, label, isRequired });
  if (syncError) return syncError;

  if (value?.trim()) {
    try {
      const result = await validateFeinMutation({ fein: value.trim(), companyId });
      if (result.data && !result.data.valid) {
        return result.data.error || `${label} already exists in another company`;
      }
    } catch (error) {
      console.error('FEIN validation API error:', error);
    }
  }

  return null;
};
