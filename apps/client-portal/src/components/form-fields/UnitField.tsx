import type { TextFieldProps } from '@mui/material';

import { useEffect } from 'react';
import { useController } from 'react-hook-form';

import { Stack, IconButton, InputAdornment } from '@mui/material';

import { getUnitInputProps, validateUnitInput } from 'src/utils/form-validations';

import { Iconify } from '../iconify';
import { RHFTextField } from '../hook-form';

export type UnitFieldProps = Omit<TextFieldProps, 'name' | 'onChange' | 'value'> & {
  name: string;
  min?: number;
  max?: number;
};

export const UnitField = ({ name, min, slotProps, max, ...other }: UnitFieldProps) => {
  const { field } = useController({ name });
  const inputProps = getUnitInputProps();

  const handleChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const input = event.target;
    const cursorPosition = input.selectionStart;
    const formatted = validateUnitInput(event.target.value);

    field.onChange(formatted);

    requestAnimationFrame(() => {
      if (cursorPosition !== null) {
        input.setSelectionRange(cursorPosition, cursorPosition);
      }
    });
  };

  const handleIncrement = () => {
    const currentValue = Number.parseInt(field.value || '0', 10);
    const newValue = max ? Math.min(currentValue + 1, max) : currentValue + 1;
    field.onChange(newValue.toString());
  };

  const handleDecrement = () => {
    const currentValue = Number.parseInt(field.value || '0', 10);
    const newValue = min ? Math.max(currentValue - 1, min) : currentValue - 1;
    field.onChange(newValue.toString());
  };

  useEffect(() => {
    if (field.value) {
      const formatted = validateUnitInput(String(field.value));
      if (formatted !== field.value) {
        field.onChange(formatted);
      }
    }
  }, [field.value, field.onChange, field]);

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
          endAdornment: (
            <InputAdornment position="end">
              <Stack direction="column" spacing={0}>
                <IconButton
                  size="small"
                  onClick={handleIncrement}
                  disabled={
                    other.disabled || (max ? Number.parseInt(field.value || '0', 10) >= max : false)
                  }
                  sx={{ width: 20, height: 16, minHeight: 16 }}
                >
                  <Iconify icon="octicon:triangle-up" width={12} />
                </IconButton>
                <IconButton
                  size="small"
                  onClick={handleDecrement}
                  disabled={
                    other.disabled || (min ? Number.parseInt(field.value || '0', 10) <= min : false)
                  }
                  sx={{ width: 20, height: 16, minHeight: 16 }}
                >
                  <Iconify icon="octicon:triangle-down" width={12} />
                </IconButton>
              </Stack>
            </InputAdornment>
          ),
        },
      }}
    />
  );
};
