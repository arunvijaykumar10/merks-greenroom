import _ from 'lodash';

const documentValidationRules = {
  us_passport: {
    length: { exact: 9 },
    pattern: /^[A-Za-z\d]+$/,
    error: 'Passport number must be exactly 9 characters with letters and numbers only',
  },
  driver_license: {
    length: { min: 6, max: 12 },
    pattern: /^[A-Za-z\d-]+$/,
    startPattern: /^-/,
    error:
      'Driver license number must be 6-12 characters (letters, numbers, hyphens) and cannot start with hyphen',
  },
  green_card: {
    length: { exact: 13 },
    pattern: /^[A-Za-z]{3}\d{10}$/,
    error: 'Green card number must be 3 letters followed by 10 digits (e.g., ABC1234567890)',
  },
  work_auth_document: {
    length: { min: 8, max: 12 },
    pattern: /^[A-Za-z\d]+$/,
    error:
      'Work authorization document number must be 8-12 characters with letters and numbers only',
  },
} as const;

const validateLength = (value: string, rule: any): boolean => {
  if (rule.exact) return value.length === rule.exact;
  return value.length >= (rule.min || 0) && value.length <= (rule.max || Infinity);
};

const validateSpecificDocument = (value: string, documentType: string): string | null => {
  const rule = documentValidationRules[documentType as keyof typeof documentValidationRules];
  if (!rule) return null;

  if (!validateLength(value, rule.length)) return rule.error;
  if (!rule.pattern.test(value)) return rule.error;
  if ('startPattern' in rule && rule.startPattern.test(value)) return rule.error;

  return null;
};

const validateGenericDocument = (value: string, label: string): string | null => {
  if (_.size(value) > 30) return `${label} must be 30 characters or less`;
  if (_.startsWith(value, '-') || _.startsWith(value, '_'))
    return `${label} cannot start with a hyphen or underscore`;
  if (_.includes(value, '--')) return `${label} cannot contain consecutive hyphens`;
  if (_.includes(value, '__')) return `${label} cannot contain consecutive underscores`;
  if (!/^[A-Za-z\d-_]+$/.test(value))
    return `${label} can only contain letters, numbers, hyphens, and underscores`;
  if (!/[A-Za-z\d]/.test(value)) return `${label} must contain at least one letter or number`;
  return null;
};

export const validateDocumentNumber = ({
  value,
  label,
  isRequired = false,
  documentType,
}: {
  value: string | null | undefined;
  label: string;
  isRequired?: boolean;
  documentType?: string;
}): string | null => {
  if (!value?.trim()) return isRequired ? `${label} is required` : null;

  return documentType
    ? validateSpecificDocument(value, documentType)
    : validateGenericDocument(value, label);
};

const authorityValidationChecks = [
  {
    test: (v: string) => _.startsWith(v, ' '),
    error: (l: string) => `${l} cannot start with spaces`,
  },
  {
    test: (v: string) => _.startsWith(v, '-') || _.startsWith(v, '.'),
    error: (l: string) => `${l} cannot start with a hyphen or period`,
  },
  {
    test: (v: string, maxLength: number) => _.size(v) > maxLength,
    error: (l: string, maxLength: number) => `${l} must be ${maxLength} characters or less`,
  },
  {
    test: (v: string) => _.includes(v, '--'),
    error: (l: string) => `${l} cannot contain consecutive hyphens`,
  },
  {
    test: (v: string) => /\.{2,}/.test(v),
    error: (l: string) => `${l} cannot contain consecutive periods`,
  },
  {
    test: (v: string) => !/^[A-Za-z\s-.()–]+$/.test(v),
    error: (l: string) =>
      `${l} can only contain letters, spaces, hyphens, periods, and parentheses`,
  },
];

export const validateIssuingAuthority = ({
  value,
  label,
  isRequired = false,
  maxLength = 100,
}: {
  value: string | null | undefined;
  label: string;
  isRequired?: boolean;
  maxLength?: number;
}): string | null => {
  if (!value?.trim()) return isRequired ? `${label} is required` : null;

  for (const check of authorityValidationChecks) {
    if (check.test(value, maxLength)) return check.error(label, maxLength);
  }

  return null;
};

const inputConfig = {
  us_passport: {
    maxLength: 9,
    allowedChars: /[A-Za-z\d]/,
    transform: (v: string) =>
      _.join(
        _.filter(_.toArray(v), (char) => /[A-Za-z\d]/.test(char)),
        ''
      ),
  },
  driver_license: {
    maxLength: 12,
    allowedChars: /[A-Za-z\d-]/,
    transform: (v: string) => {
      const chars = _.toArray(_.trimStart(v, '-'));
      const result = _.reduce(
        chars,
        (acc: string[], char, i) => {
          if (char !== '-' || char !== chars[i - 1]) {
            acc.push(char);
          }
          return acc;
        },
        []
      );
      return _.join(result, '');
    },
  },
  green_card: {
    maxLength: 13,
    allowedChars: /[A-Za-z\d]/,
    transform: (v: string) =>
      _.join(
        _.filter(_.toArray(v), (char) => /[A-Za-z\d]/.test(char)),
        ''
      ),
  },
  work_auth_document: {
    maxLength: 12,
    allowedChars: /[A-Za-z\d]/,
    transform: (v: string) =>
      _.join(
        _.filter(_.toArray(v), (char) => /[A-Za-z\d]/.test(char)),
        ''
      ),
  },
  default: {
    maxLength: 30,
    allowedChars: /[A-Za-z\d-_]/,
    transform: (v: string) => {
      const chars = _.toArray(_.trimStart(v, '-_'));
      const result = _.reduce(
        chars,
        (acc: string[], char, i) => {
          const prevChar = chars[i - 1];
          const consecutiveChars = ['-', '_'];
          if (!_.includes(consecutiveChars, char) || char !== prevChar) {
            acc.push(char);
          }
          return acc;
        },
        []
      );
      return _.join(result, '');
    },
  },
};

const controlKeys = new Set(['Backspace', 'Delete', 'ArrowLeft', 'ArrowRight', 'Tab']);

export const getDocumentNumberInputProps = (documentType?: string) => {
  const config = inputConfig[documentType as keyof typeof inputConfig] || inputConfig.default;

  return {
    inputProps: { maxLength: config.maxLength },
    onKeyDown: (e: React.KeyboardEvent<HTMLInputElement>) => {
      if (!config.allowedChars.test(e.key) && !controlKeys.has(e.key)) {
        e.preventDefault();
      }
    },
    onChange: (e: React.ChangeEvent<HTMLInputElement>) => {
      const target = e.target as HTMLInputElement;
      target.value = config.transform(target.value.toUpperCase());
    },
  };
};

const authorityAllowedChars = /[A-Za-z\s-.()–]/;
const authorityForbiddenStart = new Set([' ', '-', '.']);

export const getIssuingAuthorityInputProps = () => ({
  inputProps: {
    maxLength: 100,
    style: { textTransform: 'capitalize' as const },
  },
  onKeyDown: (e: React.KeyboardEvent<HTMLInputElement>) => {
    const target = e.target as HTMLInputElement;
    const isStartPosition = target.selectionStart === 0;
    const isForbiddenAtStart = authorityForbiddenStart.has(e.key) && isStartPosition;
    const isInvalidChar = !authorityAllowedChars.test(e.key) && !controlKeys.has(e.key);

    if (isForbiddenAtStart || isInvalidChar) {
      e.preventDefault();
    }
  },
  onChange: (e: React.ChangeEvent<HTMLInputElement>) => {
    const target = e.target as HTMLInputElement;
    const chars = _.toArray(_.trimStart(target.value, ' -.'));
    const result = _.reduce(
      chars,
      (acc: string[], char, i) => {
        const prevChar = chars[i - 1];
        const consecutiveChars = ['-', '.'];
        if (!_.includes(consecutiveChars, char) || char !== prevChar) {
          acc.push(char);
        }
        return acc;
      },
      []
    );
    target.value = _.toUpper(_.join(result, ''));
  },
});
