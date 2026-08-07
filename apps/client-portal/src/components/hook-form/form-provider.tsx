import type { UseFormReturn } from 'react-hook-form';

import { FormProvider as RHFForm } from 'react-hook-form';

import { Box } from '@mui/material';

// ----------------------------------------------------------------------

export type FormProps = {
  onSubmit?: () => void;
  children: React.ReactNode;
  methods: UseFormReturn<any>;
  id?: string;
  disabled?: boolean;
};

export function Form({ children, onSubmit, methods, id, disabled = false }: Readonly<FormProps>) {
  return (
    <RHFForm {...methods}>
      <Box sx={{ pointerEvents: disabled ? 'none' : 'auto', opacity: disabled ? 0.5 : 1 }}>
        <form onSubmit={onSubmit} noValidate autoComplete="off" id={id}>
          {children}
        </form>
      </Box>
    </RHFForm>
  );
}
