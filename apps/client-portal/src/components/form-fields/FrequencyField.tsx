import { useEffect } from 'react';
import { useFormContext } from 'react-hook-form';

import { RHFTextField } from 'src/components/hook-form';
import { type RHFAutocompleteProps } from 'src/components/hook-form';

import { CustomRHFAutoComplete } from './CustomRHFAutoComplete';

export const FREQUENCY_OPTIONS = [
  { label: 'Week', value: 'weekly' },
  { label: 'Month', value: 'monthly' },
];

type FrequencyFieldProps = Omit<RHFAutocompleteProps, 'options'> & {
  name: string;
  defaultFrequency?: string | null;
};

export const FrequencyField = ({
  name,
  label = 'Frequency',
  defaultFrequency,
  size = 'medium',
  ...other
}: FrequencyFieldProps) => {
  const { setValue } = useFormContext();

  useEffect(() => {
    if (defaultFrequency) {
      setValue(name, defaultFrequency);
    }
  }, [defaultFrequency, name, setValue]);

  return defaultFrequency ? (
    <RHFTextField name={name} label={label} value={defaultFrequency} disabled size={size} />
  ) : (
    <CustomRHFAutoComplete name={name} label={label} options={FREQUENCY_OPTIONS} {...other} />
  );
};

export { FREQUENCY_OPTIONS as frequencyOptions };
