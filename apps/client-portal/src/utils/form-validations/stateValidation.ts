export const validateState = ({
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

  if (!/^[a-zA-Z]/.test(value)) return `${label} must start with a letter`;
  if (!/^[a-zA-Z\s.-]+$/.test(value)) return `${label} contains invalid characters`;
  if (value.length < 2) return `${label} must be at least 2 characters`;
  if (value.length > 30) return `${label} cannot exceed 30 characters`;

  return null;
};

export const validateStateInput = (value: string): string =>
  value
    .replace(/^\s+/, '')
    .replace(/^[^a-zA-Z]+/, '')
    .replace(/[^a-zA-Z\s.-]/g, '');

export const getStateInputProps = () => ({
  inputProps: {
    maxLength: 30,
  },
});
