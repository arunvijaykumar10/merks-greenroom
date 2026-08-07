import type { TextFieldProps } from '@mui/material';

import { useEffect } from 'react';
import { useController } from 'react-hook-form';

import { InputAdornment } from '@mui/material';

import { validateAmountInput, getAmountInputProps } from 'src/utils/form-validations';

import { RHFTextField } from '../hook-form';

export type AmountFieldProps = Omit<TextFieldProps, 'name' | 'onChange' | 'value'> & {
  name: string;
  currency?: string;
  omitDecimal?: boolean;
};

export const AmountField = ({
  name,
  currency = '$',
  omitDecimal = false,
  slotProps,
  ...other
}: AmountFieldProps) => {
  const { field } = useController({ name });
  const inputProps = getAmountInputProps(omitDecimal);

  const handleChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const input = event.target;
    const cursorPosition = input.selectionStart;
    const formatted = validateAmountInput(event.target.value, omitDecimal);

    field.onChange(formatted);

    requestAnimationFrame(() => {
      if (cursorPosition !== null) {
        input.setSelectionRange(cursorPosition, cursorPosition);
      }
    });
  };

  useEffect(() => {
    if (field.value) {
      const formatted = validateAmountInput(String(field.value), omitDecimal);
      if (formatted !== field.value) {
        field.onChange(formatted);
      }
    }
  }, [field.value, field.onChange, field, omitDecimal]);

  return (
    <RHFTextField
      {...other}
      name={name}
      value={field.value || ''}
      onChange={handleChange}
      slotProps={{
        input: {
          ...slotProps?.input,
          ...inputProps.inputProps,
          startAdornment: <InputAdornment position="start">{currency}</InputAdornment>,
        },
      }}
    />
  );
};
