export const validateAmount = ({
  value,
  label,
  isRequired = false,
  acceptNegative = false,
  omitDecimal = false,
}: {
  value: string | null | undefined;
  label: string;
  isRequired?: boolean;
  acceptNegative?: boolean;
  omitDecimal?: boolean;
}): string | null => {
  if (!value?.trim() && !isRequired) return null;

  if (isRequired && !value?.trim()) return `${label} is required`;

  if (!value?.trim()) return null;

  const normalized = validateAmountInput(value, omitDecimal);

  if (!normalized) return `${label} must be a valid number`;

  const num = Number.parseFloat(normalized);
  if (Number.isNaN(num)) return `${label} must be a valid number`;
  if (num < 0 && !acceptNegative) return `${label} cannot be negative`;
  if (num === 0) return `${label} cannot be zero`;
  if (num > 99999999.99) return `${label} cannot exceed $99,999,999.99`;

  if (!omitDecimal) {
    const parts = normalized.split('.');
    if (parts[1] && parts[1].length > 2) {
      return `${label} must have at most 2 decimal places`;
    }
  }

  return null;
};

const cleanNumericInput = (value: string, isNegative: boolean, omitDecimal = false): string => {
  let cleaned = value
    .split('')
    .filter((char) => /[0-9.-]/.test(char))
    .join('');

  if (omitDecimal && cleaned.includes('.')) {
    cleaned = cleaned.split('.')[0];
  }

  if (isNegative && !cleaned.startsWith('-')) {
    cleaned = '-' + cleaned;
  }

  return cleaned;
};

const fixMinusSignPlacement = (cleaned: string, isNegative: boolean): string => {
  const minusCount = (cleaned.match(/-/g) || []).length;

  if (minusCount > 1 || cleaned.indexOf('-') > 0) {
    cleaned = cleaned.split('-').join('');
    if (isNegative) cleaned = '-' + cleaned;
  }

  return cleaned;
};

const handleLeadingZeros = (cleaned: string): string => {
  if (cleaned.startsWith('-0') && cleaned.length > 2) return '-';
  if (cleaned.startsWith('0') && !cleaned.startsWith('-0')) return '';
  return cleaned;
};

const handleLeadingDots = (cleaned: string): string => {
  if (cleaned.startsWith('-.')) {
    const remaining = cleaned.slice(2);
    return remaining ? '-' + remaining.slice(0, 8) : cleaned;
  }
  if (cleaned.startsWith('.')) {
    return cleaned.slice(1, 9);
  }
  return cleaned;
};

const limitDecimalPlaces = (cleaned: string, omitDecimal = false): string => {
  if (omitDecimal) {
    const integerPart = Math.trunc(Number.parseFloat(cleaned)).toString();
    const cleanIntegerPart = integerPart.split('-').join('');
    if (cleanIntegerPart.length > 8) {
      return (integerPart.startsWith('-') ? '-' : '') + cleanIntegerPart.slice(0, 8);
    }
    return integerPart;
  }

  const parts = cleaned.split('.');
  if (parts.length > 2) {
    cleaned = parts[0] + '.' + parts.slice(1).join('');
  }

  const [integerPart, decimalPart] = cleaned.split('.');

  const cleanIntegerPart = integerPart.split('-').join('');
  if (cleanIntegerPart.length > 8) {
    const limitedInteger = (integerPart.startsWith('-') ? '-' : '') + cleanIntegerPart.slice(0, 8);
    return decimalPart === undefined
      ? limitedInteger
      : limitedInteger + '.' + decimalPart.slice(0, 2);
  }

  if (decimalPart === undefined) {
    return cleaned;
  }

  return integerPart + '.' + decimalPart.slice(0, 2);
};

export const validateAmountInput = (value: string, omitDecimal = false): string => {
  if (!value) return '';

  const isNegative = value.startsWith('-');
  let cleaned = cleanNumericInput(value, isNegative, omitDecimal);

  cleaned = fixMinusSignPlacement(cleaned, isNegative);
  cleaned = handleLeadingZeros(cleaned);
  if (!cleaned) return cleaned;

  if (!omitDecimal) {
    cleaned = handleLeadingDots(cleaned);
  }
  return limitDecimalPlaces(cleaned, omitDecimal);
};

export const getAmountInputProps = (omitDecimal = false) => ({
  inputProps: {
    inputMode: omitDecimal ? ('numeric' as const) : ('decimal' as const),
    pattern: omitDecimal ? String.raw`-?[0-9]*` : String.raw`-?[0-9]*\.?[0-9]*`,
  },
  onInput: (e: React.FormEvent<HTMLInputElement>) => {
    const target = e.target as HTMLInputElement;
    const validated = validateAmountInput(target.value, omitDecimal);
    if (target.value !== validated) {
      target.value = validated;
    }
  },
});
