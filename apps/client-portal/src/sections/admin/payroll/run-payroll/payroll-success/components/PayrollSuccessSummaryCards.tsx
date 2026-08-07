import type { PayrollOverViewResponse } from 'src/pages/admin/payroll/types';

import { Box, Card, Typography } from '@mui/material';

import { fDate } from 'src/utils/format-time';
import { fCurrency } from 'src/utils/format-number';

interface PayrollSummaryCardsProps {
  totalPayrollAmount: number;
  payrollRun: PayrollOverViewResponse['data']['payroll_run'];
}

export const PayrollSuccessSummaryCards = ({
  totalPayrollAmount,
  payrollRun,
}: PayrollSummaryCardsProps) => (
  <Box
    sx={{
      display: 'flex',
      flexDirection: { xs: 'column', sm: 'row' },
      gap: 2,
      mb: 4,
    }}
  >
    <Card sx={{ p: 2, bgcolor: 'white', position: 'relative', flex: 1 }}>
      <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
        Total Payroll
      </Typography>
      <Typography variant="h5" sx={{ fontWeight: 700 }}>
        {fCurrency(totalPayrollAmount)}
      </Typography>
    </Card>
    <Card sx={{ p: 2, bgcolor: 'white', position: 'relative', flex: 1 }}>
      <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
        Payroll Draft Date
      </Typography>
      <Typography variant="h6" sx={{ fontWeight: 600 }}>
        {payrollRun.period_start ? fDate(payrollRun.period_start, 'MMM D, YYYY') : 'N/A'}
      </Typography>
    </Card>
    <Card sx={{ p: 2, bgcolor: 'white', position: 'relative', flex: 1 }}>
      <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
        Payroll Payment Date
      </Typography>
      <Typography variant="h6" sx={{ fontWeight: 600 }}>
        {payrollRun.payday ? fDate(payrollRun.payday, 'MMM D, YYYY') : 'N/A'}
      </Typography>
    </Card>
  </Box>
);
