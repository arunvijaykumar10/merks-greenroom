import type { FormGroupProps } from '@mui/material/FormGroup';
import type { FormLabelProps } from '@mui/material/FormLabel';
import type { FormControlProps } from '@mui/material/FormControl';
import type { FormHelperTextProps } from '@mui/material/FormHelperText';

import { Controller, useFormContext } from 'react-hook-form';

import FormGroup from '@mui/material/FormGroup';
import FormLabel from '@mui/material/FormLabel';
import FormControl from '@mui/material/FormControl';
import FormControlLabel from '@mui/material/FormControlLabel';

import { HelperText } from './help-text';

export type MultiSelectOption = { label: string; value: string };

export type MultiSelectBaseProps = FormGroupProps & {
  name: string;
  label?: string;
  helperText?: React.ReactNode;
  options: MultiSelectOption[];
  slotProps?: {
    wrapper?: FormControlProps;
    formLabel?: FormLabelProps;
    helperText?: FormHelperTextProps;
  };
};

export function getSelected(selectedItems: string[], item: string) {
  return selectedItems.includes(item)
    ? selectedItems.filter((value) => value !== item)
    : [...selectedItems, item];
}

export function RHFMultiSelectBase({
  name,
  label,
  options,
  helperText,
  slotProps,
  renderControl,
  ...other
}: MultiSelectBaseProps & {
  renderControl: (
    option: MultiSelectOption,
    checked: boolean,
    onChange: () => void
  ) => React.ReactElement;
}) {
  const { control } = useFormContext();

  return (
    <Controller
      name={name}
      control={control}
      render={({ field, fieldState: { error } }) => (
        <FormControl component="fieldset" {...slotProps?.wrapper}>
          {label && (
            <FormLabel
              component="legend"
              {...slotProps?.formLabel}
              sx={[
                { mb: 1, typography: 'body2' },
                ...(Array.isArray(slotProps?.formLabel?.sx)
                  ? slotProps.formLabel.sx
                  : [slotProps?.formLabel?.sx]),
              ]}
            >
              {label}
            </FormLabel>
          )}

          <FormGroup {...other}>
            {options.map((option) => (
              <FormControlLabel
                key={option.value}
                control={renderControl(option, field.value.includes(option.value), () =>
                  field.onChange(getSelected(field.value, option.value))
                )}
                label={option.label}
              />
            ))}
          </FormGroup>

          <HelperText
            {...slotProps?.helperText}
            disableGutters
            errorMessage={error?.message}
            helperText={helperText}
          />
        </FormControl>
      )}
    />
  );
}
