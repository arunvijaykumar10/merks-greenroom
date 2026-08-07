import type { TextFieldProps } from '@mui/material';

import { useState } from 'react';
import { useController } from 'react-hook-form';

import { validateStateInput } from 'src/utils/form-validations';

import { RHFTextField } from '../hook-form';
import { LabelWithIcon } from '../LabelWithIcon';

export type StateFieldProps = Omit<TextFieldProps, 'label'> & {
  name: string;
  label?: string;
};

export const StateField = ({ name, label, onChange, ...other }: StateFieldProps) => {
  const { field } = useController({ name });
  const [isFocused, setIsFocused] = useState(false);

  const handleChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const input = event.target;
    const cursorPosition = input.selectionStart;
    const validated = validateStateInput(event.target.value);

    field.onChange(validated);
    onChange?.(event);

    requestAnimationFrame(() => {
      if (cursorPosition !== null) {
        input.setSelectionRange(cursorPosition, cursorPosition);
      }
    });
  };

  return (
    <RHFTextField
      name={name}
      value={field.value || ''}
      label={
        label ? (
          <LabelWithIcon
            label={label}
            showIcon={isFocused}
            title={`${label} can only contain letters, spaces, and hyphens (max 30 characters)`}
          />
        ) : undefined
      }
      onChange={handleChange}
      onFocus={() => setIsFocused(true)}
      onBlur={() => setIsFocused(false)}
      slotProps={{
        htmlInput: {
          maxLength: 30,
        },
      }}
      {...other}
    />
  );
};
