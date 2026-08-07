import { useController } from 'react-hook-form';

import { InputAdornment, type TextFieldProps } from '@mui/material';

import { RHFTextField } from '../hook-form';
import { validatePercentageInput, getPercentageInputProps } from '../../utils/form-validations';

export type PercentageFieldProps = Omit<TextFieldProps, 'name' | 'onChange' | 'value'> & {
  name: string;
};

export const PercentageField = ({ name, ...other }: PercentageFieldProps) => {
  const { field } = useController({ name });
  const inputProps = getPercentageInputProps();

  const handleChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const input = event.target;
    const cursorPosition = input.selectionStart;
    const formatted = validatePercentageInput(event.target.value);

    field.onChange(formatted);

    requestAnimationFrame(() => {
      if (cursorPosition !== null) {
        input.setSelectionRange(cursorPosition, cursorPosition);
      }
    });
  };

  return (
    <RHFTextField
      {...other}
      name={name}
      value={field.value || ''}
      onChange={handleChange}
      slotProps={{
        input: {
          ...inputProps.inputProps,
          startAdornment: <InputAdornment position="start">%</InputAdornment>,
        },
        htmlInput: {
          maxLength: inputProps.inputProps.maxLength,
        },
      }}
    />
  );
};
