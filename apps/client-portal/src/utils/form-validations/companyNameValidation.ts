export const validateCompanyName = ({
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

  if (value.length < 2) return `${label} must be at least 2 characters`;
  if (value.length > 100) return `${label} cannot exceed 100 characters`;
  if (!/^[a-zA-Z0-9\s&.,'-]+$/.test(value)) return `${label} contains invalid characters`;

  return null;
};
