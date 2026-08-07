export const formatDecimal = (value?: string | number | null): string => {
  if (!value) return '';
  const num = parseFloat(String(value));
  return num % 1 === 0 ? num.toFixed(2) : String(num);
};
