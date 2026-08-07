import type { RHFAutocompleteProps } from 'src/components/hook-form';

import { CustomRHFAutoComplete } from './CustomRHFAutoComplete';

type GenderFieldProps = Omit<RHFAutocompleteProps, 'options'>;

export const GENDER_OPTIONS = [
  { label: 'Male', value: 'male' },
  { label: 'Female', value: 'female' },
  { label: 'Other', value: 'other' },
  { label: 'Prefer not to say', value: 'prefer_not_to_say' },
];

export function GenderField({ name, ...other }: Readonly<GenderFieldProps>) {
  return <CustomRHFAutoComplete name={name} options={GENDER_OPTIONS} {...other} />;
}
