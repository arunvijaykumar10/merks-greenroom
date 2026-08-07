const PASSWORD_REGEX = {
  lower: /[a-z]/,
  upper: /[A-Z]/,
  number: /\d/,
  special: /[^A-Za-z\d\s]/,
};

export const validatePassword = ({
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

  if (value.length < 8) {
    return `${label} must be at least 8 characters`;
  }

  const missing: string[] = [];

  if (!PASSWORD_REGEX.lower.test(value)) missing.push('lowercase');
  if (!PASSWORD_REGEX.upper.test(value)) missing.push('uppercase');
  if (!PASSWORD_REGEX.number.test(value)) missing.push('number');
  if (!PASSWORD_REGEX.special.test(value)) missing.push('special character');

  if (missing.length > 0) {
    return `${label} must include ${missing.join(', ')}`;
  }

  return null;
};
