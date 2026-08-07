export const validatePercentageInput = (value: string): string => {
  if (!value) return '';

  let cleaned = value.replace(/[^0-9.]/g, '');

  if (cleaned.startsWith('.')) {
    cleaned = '0' + cleaned;
  }

  const parts = cleaned.split('.');
  if (parts.length > 2) {
    cleaned = parts[0] + '.' + parts.slice(1).join('');
  }

  if (parts[1] && parts[1].length > 2) {
    cleaned = parts[0] + '.' + parts[1].slice(0, 2);
  }

  return cleaned;
};

export const getPercentageInputProps = () => ({
  inputProps: {
    inputMode: 'decimal' as const,
    pattern: '[0-9]*\\.?[0-9]*',
    maxLength: 6,
  },
  onInput: (e: React.FormEvent<HTMLInputElement>) => {
    const target = e.target as HTMLInputElement;
    const validated = validatePercentageInput(target.value);
    if (target.value !== validated) {
      target.value = validated;
    }
  },
});

export const validatePercentage = ({
  value,
  label,
  isRequired = false,
  min = 0,
  max = 100,
}: {
  value: string | number | null | undefined;
  label: string;
  isRequired?: boolean;
  min?: number;
  max?: number;
}): string | null => {
  if (value === null || value === undefined) return isRequired ? `${label} is required` : null;
  const val = String(value);

  if (!val?.trim()) {
    return isRequired ? `${label} is required` : null;
  }

  const num = parseFloat(val);
  if (isNaN(num)) return `${label} must be a valid number`;
  if (num < min) return `${label} cannot be less than ${min}`;
  if (num > max) return `${label} cannot exceed ${max}`;

  return null;
};
