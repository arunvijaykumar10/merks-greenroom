// Generic validation for required fields
export const validateRequired = ({
  value,
  label,
}: {
  value: any;
  label: string;
}): string | null => {
  if (!value || (typeof value === 'string' && !value.trim())) {
    return `${label} is required`;
  }
  return null;
};

// Generic validation for matching fields (like confirm password/account)
export const validateMatch = ({
  value1,
  value2,
  label,
}: {
  value1: any;
  value2: any;
  label: string;
}): string | null => {
  if (value1 && value2 && value1 !== value2) {
    return `${label} do not match`;
  }
  return null;
};

// Generic validation for alphanumeric codes
export const validateAlphanumericCode = ({
  value,
  label,
  isRequired = false,
  maxLength = 10,
}: {
  value: string | null | undefined;
  label: string;
  isRequired?: boolean;
  maxLength?: number;
}): string | null => {
  if (!value?.trim()) {
    return isRequired ? `${label} is required` : null;
  }

  if (value.length > maxLength) return `${label} cannot exceed ${maxLength} characters`;
  if (!/^[A-Za-z0-9]*$/.test(value)) return `${label} can only contain letters and numbers`;

  return null;
};

// Generic validation for numeric codes
export const validateNumericCode = ({
  value,
  label,
  isRequired = false,
  exactLength,
}: {
  value: string | null | undefined;
  label: string;
  isRequired?: boolean;
  exactLength?: number;
}): string | null => {
  if (!value?.trim()) {
    return isRequired ? `${label} is required` : null;
  }

  if (!/^\d+$/.test(value)) return `${label} must contain only digits`;
  if (exactLength && value.length !== exactLength) {
    return `${label} must be exactly ${exactLength} digits`;
  }
  if (/^0+$/.test(value)) return `${label} cannot be all zeros`;

  return null;
};
