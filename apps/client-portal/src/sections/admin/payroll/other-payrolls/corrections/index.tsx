import { useEffect, forwardRef, useImperativeHandle } from 'react';

import { Box, Stack, Typography } from '@mui/material';

import { fDate } from 'src/utils/format-time';

import { SplashScreen } from 'src/components/loading-screen';
import { Form, RHFAutocomplete } from 'src/components/hook-form';

import { usePayrollData, usePayrollForm } from '../../shared/hooks';

import type { PayrollRunFormData } from '../../payrollRunSchema';

interface PayrollCorrectionsRef {
  submit: () => Promise<number | undefined>;
}

export const PayrollCorrections = forwardRef<PayrollCorrectionsRef>((_, ref) => {
  const { paidPeriods, payday } = usePayrollData();
  const { methods, onSubmit, isCreating } = usePayrollForm(true);
  const { handleSubmit, setValue, watch } = methods;

  useEffect(() => {
    if (paidPeriods.length > 0 && !watch('reRunPayPeriod')) {
      setValue('reRunPayPeriod', paidPeriods[0]);
    }
  }, [paidPeriods, setValue, watch]);

  useImperativeHandle(ref, () => ({
    submit: async () => await onSubmit(),
  }));

  const handleCorrectionsSubmit = async (data: PayrollRunFormData) => {
    // This is for form submission, but we'll use the ref method instead
  };

  if (isCreating) return <SplashScreen />;

  return (
    <Form methods={methods} onSubmit={handleSubmit(handleCorrectionsSubmit)}>
      <Box
        sx={{
          backgroundColor: '#F0F4FF',
          p: 3,
          borderRadius: 2,
          mt: 2,
        }}
      >
        <Stack spacing={1}>
          <Typography variant="subtitle1" fontWeight="medium">
            Rerun Payroll for Missing Employees
          </Typography>
          <Typography variant="body2" color="text.secondary">
            Select a previously processed payroll period to create a correction run for employees
            who were missed during the original payroll processing.
          </Typography>
          <Stack direction="row" spacing={2} alignItems="center" sx={{ mt: 2 }}>
            <RHFAutocomplete
              name="reRunPayPeriod"
              size="small"
              options={paidPeriods}
              getOptionLabel={(option) => option.label}
              isOptionEqualToValue={(option, value) => option.id === value.id}
              sx={{ width: 400 }}
              disableClearable
            />
            {payday && (
              <Typography variant="body2" color="text.secondary">
                Payday: {fDate(payday, 'ddd. MMM D, YYYY')}
              </Typography>
            )}
          </Stack>
        </Stack>
      </Box>
    </Form>
  );
});
