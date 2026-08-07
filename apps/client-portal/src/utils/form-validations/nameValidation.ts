import _ from 'lodash';

export const validateName = ({
  value,
  label,
  isRequired = false,
  maxLength = 64,
  allowDigits = false,
}: {
  value: string | null | undefined;
  label: string;
  isRequired?: boolean;
  maxLength?: number;
  allowDigits?: boolean;
}): string | null => {
  if (value == null || value.trim() === '') {
    return isRequired ? `${label} is required` : null;
  }

  if (/^\s+$/.test(value)) {
    return `${label} cannot be only spaces`;
  }

  if (value.length > maxLength) {
    return `${label} cannot exceed ${maxLength} characters`;
  }

  const invalidChars = allowDigits
    ? /[!@#$%*+=\]{}|\\:;"<>?/~`]/.test(value)
    : /[0-9!@#$%*+=\]{}|\\:;"<>?/~`]/.test(value);

  if (invalidChars) {
    const allowedChars = allowDigits
      ? 'letters, numbers, apostrophes, hyphens, periods, commas, ampersands, and spaces'
      : 'letters, apostrophes, hyphens, periods, commas, ampersands, and spaces';
    return `${label} can only contain ${allowedChars}`;
  }

  if (/\s{3,}/.test(value) || /-{3,}/.test(value) || /'{3,}/.test(value) || /\.{3,}/.test(value)) {
    return `${label} cannot contain the same special character 3 times consecutively`;
  }

  if (/['\s-.]{6,}/.test(value)) {
    return `${label} cannot contain more than 5 consecutive special characters`;
  }

  const hasLetter = /[A-Za-z\u00c0-\u00ff]/.test(value);
  if (!hasLetter) {
    return `${label} must contain at least one letter`;
  }

  return null;
};

export const validateNameInput = (
  value: string,
  allowAlphaOnly: boolean,
  allowDigits: boolean
): string => {
  if (_.isEmpty(value)) return '';

  const chars = _.toArray(value);

  // Always allow space ' '
  const base = String.raw`[A-Za-zÀ-ÿ'\-.,& ]`;

  let pattern;

  if (allowAlphaOnly) {
    pattern = allowDigits ? /[A-Za-zÀ-ÿ0-9\s]/ : /[A-Za-zÀ-ÿ\s]/;
  } else {
    pattern = allowDigits ? new RegExp(`${base}|[0-9]`) : new RegExp(base);
  }

  const validChars = _.filter(chars, (char) => pattern.test(char));

  const specials = new Set(["'", '-', ' ', '.', ',', '&']);

  return _.reduce(
    validChars,
    (result, char) => {
      const isSpecial = specials.has(char);

      const sameCount = _.takeRightWhile(result, (c) => c === char).length;
      const specialCount = _.takeRightWhile(result, (c) => specials.has(c)).length;

      // limit repeating special chars
      if (isSpecial && sameCount >= 2) return result;
      if (isSpecial && specialCount >= 5) return result;

      return result + char;
    },
    ''
  );
};
