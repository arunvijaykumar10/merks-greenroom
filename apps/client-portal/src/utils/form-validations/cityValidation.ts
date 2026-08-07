export const validateCity = ({
  value,
  label,
  isRequired = false,
}: {
  value: string | null | undefined;
  label: string;
  isRequired?: boolean;
}): string | null => {
  if (!value && isRequired) return `${label} is required`;
  if (!value) return null;

  if (!/^[a-zA-Z]/.test(value)) return `${label} must start with a letter`;
  if (!/^[a-zA-Z\s'.-]+$/.test(value))
    return `${label} can only contain letters, spaces, apostrophes, hyphens, and periods`;
  if (/(\s)\1+|('')|(\.\.)|(--)/.test(value))
    return `${label} cannot have consecutive same special characters`;
  if (value.length < 2) return `${label} must be at least 2 characters long`;
  if (value.length > 24) return `${label} must be 24 characters or less`;

  return null;
};

export const validateCityInput = (value: string): string => {
  if (!value) return '';

  let result = '';
  let prevChar = '';
  let started = false;

  for (const char of value) {
    if (!started && /\s/.test(char)) continue;

    if (!started && !/[a-zA-Z]/.test(char)) continue;

    started = true;

    if (/[a-zA-Z\s'.-]/.test(char)) {
      if (/[\s'.-]/.test(char) && char === prevChar) continue;

      result += char;
      prevChar = char;
    }
  }

  return result;
};

export const getCityInputProps = () => ({
  inputProps: {
    maxLength: 24,
  },
});
