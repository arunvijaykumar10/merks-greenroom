import type { TextFieldProps } from '@mui/material';

import { RHFTextField } from '../hook-form';

export type NumericCodeFieldProps = TextFieldProps & {
  name: string;
};
export const NumericCodeField = ({ name, label, ...other }: NumericCodeFieldProps) => (
  <RHFTextField
    name={name}
    label={label}
    slotProps={{
      input: {
        inputMode: 'numeric',
        onKeyDown: (e) => {
          const allowedKeys = ['Backspace', 'Delete', 'ArrowLeft', 'ArrowRight', 'Tab', '-'];
          if (!/^\d$/.test(e.key) && !allowedKeys.includes(e.key)) {
            e.preventDefault();
          }
        },
      },
    }}
    {...other}
  />
);
