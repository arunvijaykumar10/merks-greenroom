import React from 'react';
import { useController, useFormContext } from 'react-hook-form';

import { Box, Typography } from '@mui/material';

import { validateEmailInput } from 'src/utils/form-validations';

import { RHFTextField } from '../hook-form';
import { RHFTypeaheadField } from './TypeAheadField';

interface EmailOptionForRender {
  label: string;
  value: string | number;
  subtitle?: string;
}

const renderEmailOption = (
  props: React.HTMLAttributes<HTMLLIElement>,
  option: string | EmailOptionForRender
) => {
  if (typeof option === 'string') {
    return (
      <Box component="li" {...props}>
        <Typography variant="body2">{option}</Typography>
      </Box>
    );
  }

  const subtitle = option.subtitle || '';
  return (
    <Box component="li" {...props}>
      <Box>
        <Typography variant="body2">{option.label}</Typography>
        <Typography variant="caption" color="text.secondary">
          {subtitle}
        </Typography>
      </Box>
    </Box>
  );
};

export type EmailOption = {
  id: number | string;
  label: string;
  value: string | number;
  is_user?: boolean;
};

export type EmailFieldProps = {
  name: string;
  isPayeeEmailField?: boolean;
  options?: EmailOption[];
  label?: string;
  placeholder?: string;
  helperText?: React.ReactNode;
  disabled?: boolean;
  required?: boolean;
  size?: 'small' | 'medium';
  fullWidth?: boolean;
  variant?: 'outlined' | 'filled' | 'standard';

  onChange?: (event: React.ChangeEvent<HTMLInputElement>) => void;
  onUserIdSelect?: (userId: number, email: string, isUser: boolean) => void;
  isShrink?: boolean;
};

export const EmailField = (props: EmailFieldProps) => {
  const {
    name,
    onChange,
    isPayeeEmailField,
    options,
    onUserIdSelect,
    isShrink = false,
    ...other
  } = props;

  const { field } = useController({ name });
  const { setValue } = useFormContext();

  const onEmailSelect = (
    __: React.SyntheticEvent,
    newValue: string | number | null | undefined | EmailOption
  ) => {
    try {
      if (typeof newValue === 'string') {
        setValue(name, newValue);
      } else if (newValue && typeof newValue === 'object' && 'value' in newValue) {
        setValue(name, newValue.value);
        const email = typeof newValue.value === 'string' ? newValue.value : String(newValue.value);
        const isUser = newValue.is_user ?? true;
        onUserIdSelect?.(Number(newValue.id), email, isUser);
      }
    } catch (error) {
      console.error('Error handling email selection:', error);
    }
  };

  const handleChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    try {
      const input = event.target;
      const cursorPosition = input.selectionStart;
      const validated = validateEmailInput(event.target.value.toLowerCase());

      field.onChange(validated);
      onChange?.(event);

      requestAnimationFrame(() => {
        if (cursorPosition !== null) {
          input.setSelectionRange(cursorPosition, cursorPosition);
        }
      });
    } catch (error) {
      console.error('Error handling email input change:', error);
    }
  };

  if (isPayeeEmailField && options) {
    return (
      <RHFTypeaheadField
        name={name}
        options={options}
        label={other.label}
        disabled={other.disabled}
        size={other.size}
        fullWidth={other.fullWidth}
        extraAction={onEmailSelect}
        renderOption={renderEmailOption}
        onInputChange={(_, newInputValue) => newInputValue.toLowerCase()}
      />
    );
  }

  return (
    <RHFTextField
      name={name}
      type="email"
      value={field.value || ''}
      onChange={handleChange}
      slotProps={{
        htmlInput: {
          maxLength: 64,
        },
        ...(isShrink && {
          inputLabel: {
            shrink: isShrink,
          },
        }),
      }}
      {...other}
    />
  );
};
