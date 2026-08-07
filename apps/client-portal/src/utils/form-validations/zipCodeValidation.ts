export const validateZipCodeInput = (value: string): string => {
  if (!value) return '';

  return value.replace(/\D/g, '').slice(0, 5);
};

export const getZipCodeInputProps = () => ({
  inputProps: {
    inputMode: 'numeric' as const,
    pattern: '[0-9]*',
    maxLength: 5,
  },
  onInput: (e: React.FormEvent<HTMLInputElement>) => {
    const target = e.target as HTMLInputElement;
    const validated = validateZipCodeInput(target.value);
    if (target.value !== validated) {
      target.value = validated;
    }
  },
});

export const validateZipCode = ({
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

  if (!/^\d{5}$/.test(value)) return `${label} must be exactly 5 digits`;
  if (/^0+$/.test(value)) return `${label} cannot be all zeros`;

  return null;
};
