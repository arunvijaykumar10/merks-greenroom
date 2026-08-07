import { Controller, useFormContext } from 'react-hook-form';

import FormControl from '@mui/material/FormControl';

import { RHFRadioGroup, type RHFRadioGroupProps } from '../hook-form/rhf-radio-group';

// ----------------------------------------------------------------------

export type CustomRHFRadioGroupProps = RHFRadioGroupProps & {
  disabled?: boolean;
  extraActions?: () => void;
};

export function CustomRHFRadioGroup({
  disabled = false,
  extraActions,
  slotProps,
  options,
  ...other
}: CustomRHFRadioGroupProps) {
  const { control } = useFormContext();

  return (
    <Controller
      name={other.name}
      control={control}
      render={({ field }) => (
        <FormControl component="fieldset" disabled={disabled} {...slotProps?.wrapper}>
          <RHFRadioGroup
            {...other}
            options={options}
            slotProps={{
              ...slotProps,
              wrapper: undefined,
              radio: {
                ...slotProps?.radio,
                disabled,
              },
            }}
            onChange={(event) => {
              if (!disabled) {
                field.onChange(event.target.value);
                extraActions?.();
              }
            }}
          />
        </FormControl>
      )}
    />
  );
}
