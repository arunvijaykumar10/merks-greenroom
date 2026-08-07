import { useState } from 'react';

import { IconButton, InputAdornment } from '@mui/material';

import { Iconify } from 'src/components/iconify';
import { RHFTextField, type RHFTextFieldProps } from 'src/components/hook-form';

export type PasswordFieldProps = RHFTextFieldProps;

export const PasswordField = (props: PasswordFieldProps) => {
  const [showPassword, setShowPassword] = useState(false);

  return (
    <RHFTextField
      {...props}
      type={showPassword ? 'text' : 'password'}
      slotProps={{
        input: {
          endAdornment: (
            <InputAdornment position="end">
              <IconButton onClick={() => setShowPassword(!showPassword)} edge="end">
                <Iconify
                  icon={showPassword ? 'solar:eye-bold' : 'solar:eye-closed-bold'}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                />
              </IconButton>
            </InputAdornment>
          ),
        },
        inputLabel: {
          shrink: true,
        },
        htmlInput: {
          maxLength: 24,
        },
      }}
    />
  );
};
