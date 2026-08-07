import _ from 'lodash';

export const validateAddress = ({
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

  if (!/^[\p{L}\p{N}]/u.test(value)) return `${label} must start with a letter or number`;

  if (!/^[\p{L}\p{N}\s,.'&#/-]*$/u.test(value))
    return `${label} can only contain letters, numbers, spaces, and ,.-/'&# characters`;
  if (/([,.'&#/-])\1+/.test(value))
    return `${label} cannot have the same consecutive special characters`;

  if ((value.match(/[-/'&#]/g) || []).length > 5)
    return `${label} can have maximum 5 special characters`;
  if (value.length > 64) return `${label} must be 64 characters or less`;

  return null;
};

export const validateAddressInput = (value: string): string => {
  if (!value) return '';

  const chars = _.toArray(value);
  const result: string[] = [];
  let prevChar = '';
  let started = false;

  _.reduce(
    chars,
    (acc, char) => {
      if (!started && _.trimStart(char) === '') return acc;

      if (!started && !/[\p{L}\p{N}]/u.test(char)) return acc;

      started = true;

      if (/[\p{L}\p{N}\s,.'&#/-]/u.test(char)) {
        if (/[,.'&#/-]/.test(char) && char === prevChar) return acc;

        result.push(char);
        prevChar = char;
      }

      return acc;
    },
    ''
  );

  return _.join(result, '');
};

export const getAddressInputProps = () => ({
  inputProps: {
    maxLength: 64,
  },
});
