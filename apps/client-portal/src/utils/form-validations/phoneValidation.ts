export const validatePhoneNumberInput = (value: string): string => {
  if (!value) return '';

  const cleaned = value.replace(/\D/g, '');

  if (cleaned.startsWith('0')) {
    return '';
  }

  if (cleaned.length >= 7) {
    return `(${cleaned.slice(0, 3)})-${cleaned.slice(3, 6)}-${cleaned.slice(6, 10)}`;
  } else if (cleaned.length >= 4) {
    return `(${cleaned.slice(0, 3)})-${cleaned.slice(3)}`;
  } else if (cleaned.length >= 1) {
    return `(${cleaned}`;
  }

  return cleaned;
};

export const getPhoneNumberInputProps = () => ({
  inputProps: {
    inputMode: 'tel' as const,
    pattern: '[0-9]*',
    maxLength: 14,
  },
  onInput: (e: React.FormEvent<HTMLInputElement>) => {
    const target = e.target as HTMLInputElement;
    const validated = validatePhoneNumberInput(target.value);
    if (target.value !== validated) {
      target.value = validated;
    }
  },
});

export const validatePhoneNumber = ({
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

  const cleaned = value.replace(/\D/g, '');

  if (cleaned.length !== 10) return `${label} must be exactly 10 digits`;
  if (/^0+$/.test(cleaned)) return `${label} cannot be all zeros`;
  if (cleaned.startsWith('0')) return `${label} cannot start with 0`;

  return null;
};
