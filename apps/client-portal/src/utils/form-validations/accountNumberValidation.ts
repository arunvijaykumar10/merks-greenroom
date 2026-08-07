export const validateAccountNumberInput = (value: string): string => {
  if (!value) return '';
  const digits = value.replace(/\D/g, '');
  return digits.startsWith('0') ? digits.slice(1) : digits.slice(0, 17);
};

export const getAccountNumberInputProps = () => ({
  inputProps: {
    inputMode: 'numeric' as const,
    pattern: '[0-9]*',
    maxLength: 17,
  },
  onInput: (e: React.FormEvent<HTMLInputElement>) => {
    const target = e.target as HTMLInputElement;
    const validated = validateAccountNumberInput(target.value);
    if (target.value !== validated) {
      target.value = validated;
    }
  },
});

export const validateAccountNumber = (value: string): string | null => {
  if (!value?.trim()) return null;

  if (value.length < 4) return 'Account number must be at least 4 characters';
  if (value.length > 17) return 'Account number cannot exceed 17 characters';
  if (!/^\d+$/.test(value)) return 'Account number must contain only digits';
  if (value.startsWith('0')) return 'Account number cannot start with 0';
  if (/^0+$/.test(value)) return 'Account number cannot be all zeros';

  return null;
};
