export const validateEmail = ({
  value,
  label,
  isRequired = false,
}: {
  value: string | null | undefined;
  label: string;
  isRequired?: boolean;
}): string | null => {
  const email = value?.trim() || '';

  if (!email) {
    return isRequired ? `${label} is required` : null;
  }

  if (email.length > 64) {
    return `${label} cannot exceed 64 characters`;
  }

  const EMAIL_REGEX =
    /^(?!.*\.\.)(?=.{1,254}$)(?=.{1,64}@)[A-Za-z0-9.!#$%&'*+/=?^_`{|}~-]+@(?:[A-Za-z0-9-]{1,63}\.)+[A-Za-z]{2,63}$/;

  if (!EMAIL_REGEX.test(email)) {
    return `${label} must be a valid email address`;
  }

  return null;
};

export const validateEmailInput = (value: string): string => value.toLowerCase().trim();
