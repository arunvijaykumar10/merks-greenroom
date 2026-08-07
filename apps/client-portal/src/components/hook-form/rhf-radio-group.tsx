import type { RadioProps } from '@mui/material/Radio';
import type { FormLabelProps } from '@mui/material/FormLabel';
import type { RadioGroupProps } from '@mui/material/RadioGroup';
import type { FormControlProps } from '@mui/material/FormControl';
import type { FormHelperTextProps } from '@mui/material/FormHelperText';

import _ from 'lodash';
import { Controller, useFormContext } from 'react-hook-form';

import Radio from '@mui/material/Radio';
import { Typography } from '@mui/material';
import FormLabel from '@mui/material/FormLabel';
import RadioGroup from '@mui/material/RadioGroup';
import FormControl from '@mui/material/FormControl';
import FormControlLabel from '@mui/material/FormControlLabel';

import { HelperText } from './help-text';

// ----------------------------------------------------------------------

export type RHFRadioGroupProps = RadioGroupProps & {
  name: string;
  label?: string;
  options: { label: string; value: string | boolean; disabled?: boolean; infoMsg?: string }[];
  helperText?: React.ReactNode;
  disabled?: boolean;
  slotProps?: {
    wrapper?: FormControlProps;
    radio?: RadioProps;
    formLabel?: FormLabelProps;
    helperText?: FormHelperTextProps;
  };
};

export function RHFRadioGroup({
  sx,
  name,
  label,
  options,
  helperText,
  disabled = false,
  slotProps,
  ...other
}: RHFRadioGroupProps) {
  const { control } = useFormContext();

  const labelledby = `${name}-radios`;

  const getFieldValue = (fieldValue: unknown): string | number | boolean => {
    if (_.isBoolean(fieldValue)) {
      return String(fieldValue);
    }

    if (_.isObject(fieldValue)) {
      const inner = _.get(fieldValue, 'value');

      if (_.isBoolean(inner)) return inner;
      if (!_.isNil(inner)) return inner as string | number;

      return '';
    }

    if (!_.isNil(fieldValue)) {
      return fieldValue as string | number;
    }

    // fallback
    return '';
  };

  return (
    <Controller
      name={name}
      control={control}
      render={({ field, fieldState: { error } }) => (
        <FormControl component="fieldset" disabled={disabled} {...slotProps?.wrapper}>
          {label && (
            <FormLabel
              id={labelledby}
              component="legend"
              {...slotProps?.formLabel}
              sx={[
                { mb: 1, typography: 'body2' },
                ...(Array.isArray(slotProps?.formLabel?.sx)
                  ? (slotProps?.formLabel?.sx ?? [])
                  : [slotProps?.formLabel?.sx]),
              ]}
            >
              {label}
            </FormLabel>
          )}

          <RadioGroup
            {...field}
            value={getFieldValue(field.value)}
            onChange={(event) => field.onChange(event.target.value)}
            aria-labelledby={labelledby}
            sx={sx}
            {...other}
          >
            {options.map((option) => (
              <div key={option.label}>
                <FormControlLabel
                  value={option.value}
                  disabled={disabled || option.disabled}
                  control={
                    <Radio
                      {...slotProps?.radio}
                      slotProps={{
                        input: {
                          id: `${option.label}-radio`,
                          ...(!option.label && { 'aria-label': `${option.label} radio` }),
                          ...slotProps?.radio?.slotProps?.input,
                        },
                      }}
                    />
                  }
                  label={option.label}
                />
                {option.infoMsg && (
                  <Typography variant="caption" color="error">
                    {option.infoMsg}
                  </Typography>
                )}
              </div>
            ))}
          </RadioGroup>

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
