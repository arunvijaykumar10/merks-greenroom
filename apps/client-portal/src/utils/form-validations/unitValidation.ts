import _ from 'lodash';

const validateUnitRange = (num: number, label: string, acceptNegative: boolean): string | null => {
  if (acceptNegative) {
    return num < -8 || num > 8 ? `${label} must be between -8 and 8` : null;
  }
  if (num < 0) return `${label} cannot be negative`;
  return num > 8 ? `${label} must be between 0 and 8` : null;
};

export const validateUnit = ({
  value,
  label,
  isRequired = false,
  acceptNegative = false,
}: {
  value: string | null | undefined;
  label: string;
  isRequired?: boolean;
  acceptNegative?: boolean;
}): string | null => {
  if (!value?.trim()) return isRequired ? `${label} is required` : null;

  const normalized = validateUnitInput(value);
  if (!normalized) return `${label} must be a valid whole number`;

  if (!/^-?\d+$/.test(normalized)) return `${label} must be a whole number`;
  const num = Number.parseInt(normalized, 10);
  if (num === 0) return `${label} cannot be zero`;

  return validateUnitRange(num, label, acceptNegative);
};

export const validateUnitInput = (value: string): string => {
  if (_.isNil(value) || _.isEmpty(value)) return '';

  const isNegative = _.startsWith(value, '-');
  const decimalIndex = value.indexOf('.');
  const cleanValue = decimalIndex === -1 ? value : value.substring(0, decimalIndex);

  let cleaned = _.join(
    _.filter(_.toArray(cleanValue), (ch) => _.eq(ch, '-') || _.isInteger(_.toNumber(ch))),
    ''
  );

  const minusIndexes = _.reduce(
    _.toArray(cleaned),
    (acc, ch, idx) => (_.eq(ch, '-') ? [...acc, idx] : acc),
    [] as number[]
  );

  if (
    _.gt(_.size(minusIndexes), 1) ||
    (_.eq(_.size(minusIndexes), 1) && _.first(minusIndexes)! > 0)
  ) {
    cleaned = _.join(
      _.filter(_.toArray(cleaned), (ch) => !_.eq(ch, '-')),
      ''
    );
    if (isNegative) cleaned = '-' + cleaned;
  }

  return cleaned;
};

export const getUnitInputProps = () => ({
  inputProps: {
    inputMode: 'numeric' as const,
    pattern: String.raw`-?[0-9]*`,
  },
  onInput: (e: React.FormEvent<HTMLInputElement>) => {
    const target = e.target as HTMLInputElement;
    const validated = validateUnitInput(target.value);
    if (target.value !== validated) {
      target.value = validated;
    }
  },
});
