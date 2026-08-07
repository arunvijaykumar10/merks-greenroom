import type { PayrollRun, PayrollGrandTotals } from 'src/pages/admin/payroll/types';

import _ from 'lodash';

import { Box, Chip, Card, Stack, Button, Typography, CardContent } from '@mui/material';

import { useRouter } from 'src/routes/hooks/use-router';

import { Iconify } from 'src/components/iconify';

import { formatPayPeriod } from 'src/sections/admin/payroll/run-payroll/utils';

import { getStatus, getStatusColor } from '../../utils';

interface SuperAdminPayrollDetailHeaderProps {
  payrollId: string;
  payrollRun: PayrollRun;
  canApprove: boolean;
  onApprove: () => void;
  grandTotals?: PayrollGrandTotals;
}

export function SuperAdminPayrollDetailHeader({
  payrollId,
  payrollRun,
  canApprove,
  onApprove,
  grandTotals,
}: Readonly<SuperAdminPayrollDetailHeaderProps>) {
  const router = useRouter();

  return (
    <Box sx={{ mb: 4 }}>
      <Button
        startIcon={<Iconify icon="eva:arrow-ios-back-fill" />}
        onClick={() => router.push('/payrolls')}
        sx={{
          mb: 3,
          color: 'text.secondary',
          '&:hover': { bgcolor: 'grey.100' },
        }}
        variant="text"
      >
        Back to Payrolls
      </Button>

      <Card sx={{ mb: 3, borderRadius: 2, boxShadow: 2 }}>
        <CardContent sx={{ p: 3 }}>
          <Box display="flex" justifyContent="space-between" alignItems="flex-start" mb={3}>
            <Box>
              <Typography variant="h4" component="h1" sx={{ fontWeight: 700, mb: 1 }}>
                Payroll Run #{payrollId}
              </Typography>
              <Stack direction="row" spacing={2} alignItems="center">
                <Typography variant="body1" color="text.secondary">
                  {_.startCase(payrollRun.frequency)} •{' '}
                  {formatPayPeriod(payrollRun.period_start, payrollRun.period_end)}
                </Typography>
                <Chip
                  label={_.startCase(getStatus(payrollRun.status))}
                  color={getStatusColor(payrollRun.status as any)}
                  size="small"
                  sx={{ fontWeight: 600 }}
                />
              </Stack>
            </Box>
            {canApprove && (
              <Button
                variant="contained"
                size="large"
                onClick={onApprove}
                startIcon={<Iconify icon="eva:checkmark-fill" />}
                sx={{
                  minWidth: 180,
                  height: 48,
                  borderRadius: 2,
                  fontWeight: 600,
                  boxShadow: 2,
                }}
                disabled={!grandTotals}
              >
                Approve Payroll
              </Button>
            )}
          </Box>
        </CardContent>
      </Card>
    </Box>
  );
}
