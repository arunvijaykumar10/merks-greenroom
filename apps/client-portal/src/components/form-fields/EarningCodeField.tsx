import type { RHFAutocompleteProps } from 'src/components/hook-form';

import { CustomRHFAutoComplete } from './CustomRHFAutoComplete';

export const EARNING_CODES = [
  { label: 'Salary Rehearsal', value: 'salary_rehearsal', id: 'salary_rehearsal' },
  { label: 'Salary Performance', value: 'salary_performance', id: 'salary_performance' },
];

type EarningCodeFieldProps = Omit<RHFAutocompleteProps, 'options'>;

export function EarningCodeField({ name, ...other }: Readonly<EarningCodeFieldProps>) {
  return (
    <CustomRHFAutoComplete
      name={name}
      options={EARNING_CODES}
      sx={{ width: 200, ...other.sx }}
      {...other}
    />
  );
}

export { EARNING_CODES as earningCodeOptions };
