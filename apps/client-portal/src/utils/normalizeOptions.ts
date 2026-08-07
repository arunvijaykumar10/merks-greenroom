import _ from 'lodash';

export const normalizeOption = (
  value: string | { label: string; value: string } | null,
  options: { label: string; value: string }[]
) => {
  if (_.isNil(value)) return null;

  if (_.isString(value)) {
    return _.find(options, { value }) || null;
  }

  return value;
};
