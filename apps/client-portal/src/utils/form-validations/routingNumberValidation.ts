export const validateRoutingNumberInput = (value: string): string => {
  if (!value) return '';
  const digits = value.replace(/\D/g, '');
  return digits.slice(0, 9);
};

export const validateRoutingNumber = (value?: string | null): string | null => {
  if (!value?.trim()) return null;

  if (!/^\d{9}$/.test(value)) return 'Routing number must be exactly 9 digits';
  if (/^0+$/.test(value)) return 'Routing number cannot be all zeros';

  return null;
};
