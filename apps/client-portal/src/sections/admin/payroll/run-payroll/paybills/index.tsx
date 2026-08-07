import type { ForwardedRef } from 'react';

import { forwardRef } from 'react';

import { Stack, Typography } from '@mui/material';

export const PayrollPayBillsSection = forwardRef((props, ref: ForwardedRef<HTMLDivElement>) => (
  <Stack ref={ref} spacing={2} sx={{ p: 2, border: 1, borderColor: 'divider', borderRadius: 1 }}>
    <Typography variant="h6">Payroll Pay Bills Section</Typography>
  </Stack>
));
