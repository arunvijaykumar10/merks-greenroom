import type { ChangeEvent } from 'react';

import _ from 'lodash';

import { Box, Card, Button, Container, Typography } from '@mui/material';

import { useParams, useRouter } from 'src/routes/hooks';

import { usePayrollData } from 'src/hooks/usePayrollData';

import { fDate } from 'src/utils/format-time';
import { fCurrency } from 'src/utils/format-number';

import { useSelector } from 'src/redux/store';
import { selectCurrentCompanyId } from 'src/redux/slice/selectors';

import { Iconify } from 'src/components/iconify';
import { Scrollbar } from 'src/components/scrollbar';
import { EmptyContent } from 'src/components/empty-content';

import { formatPayPeriod } from '../../run-payroll/utils';
import { PayeeHistoryDetailTableView } from './PayeeHistoryDetailTableView';

export function PayrollHistoryDetailsView() {
  const { id } = useParams();
  const router = useRouter();
  const currentCompanyId = useSelector(selectCurrentCompanyId);

  const {
    payrollDetails,
    flattenedLineItems,
    isLoading,
    page,
    rowsPerPage,
    setPage,
    setRowsPerPage,
  } = usePayrollData(currentCompanyId, id);

  const handlePageChange = (event: unknown, newPage: number) => {
    setPage(newPage + 1);
  };

  const handleRowsPerPageChange = (event: ChangeEvent<HTMLInputElement>) => {
    const value = Number.parseInt(event.target.value, 10);
    if (!Number.isNaN(value) && value > 0) {
      setRowsPerPage(value);
      setPage(1);
    }
  };

  if (isLoading) {
    return (
      <Container maxWidth="xl" sx={{ mt: 4, mb: 4 }}>
        <EmptyContent title="Loading..." sx={{ py: 10 }} />
      </Container>
    );
  }

  if (!payrollDetails) {
    return (
      <Container maxWidth="xl" sx={{ mt: 4, mb: 4 }}>
        <EmptyContent title="Payroll not found" sx={{ py: 10 }} />
      </Container>
    );
  }

  return (
    <Container maxWidth="xl" sx={{ mt: 4, mb: 4 }}>
      <Box sx={{ display: 'flex', alignItems: 'center', mb: 3 }}>
        <Button
          startIcon={<Iconify icon="eva:arrow-ios-back-fill" />}
          color="inherit"
          onClick={() => router.back()}
          sx={{ alignSelf: 'flex-start' }}
        >
          Back to Payroll
        </Button>
      </Box>

      <Card sx={{ p: 3, mb: 3 }}>
        <Typography variant="h6" sx={{ mb: 2 }}>
          Payroll Summary
        </Typography>
        <Box
          sx={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
            gap: 2,
          }}
        >
          <Box>
            <Typography variant="body2" color="text.secondary">
              Pay Period
            </Typography>
            <Typography variant="body1">
              {formatPayPeriod(payrollDetails.period_start, payrollDetails.period_end)}
            </Typography>
          </Box>
          <Box>
            <Typography variant="body2" color="text.secondary">
              Run Date
            </Typography>
            <Typography variant="body1">{fDate(payrollDetails.run_date)}</Typography>
          </Box>
          <Box>
            <Typography variant="body2" color="text.secondary">
              Status
            </Typography>
            <Typography variant="body1">{_.startCase(payrollDetails.status)}</Typography>
          </Box>
          <Box>
            <Typography variant="body2" color="text.secondary">
              Frequency
            </Typography>
            <Typography variant="body1">{_.startCase(payrollDetails.frequency)}</Typography>
          </Box>
          <Box>
            <Typography variant="body2" color="text.secondary">
              Total Gross Wages
            </Typography>
            <Typography variant="body1">{fCurrency(payrollDetails.total_gross_wages)}</Typography>
          </Box>
          <Box>
            <Typography variant="body2" color="text.secondary">
              Total Taxes
            </Typography>
            <Typography variant="body1">{fCurrency(payrollDetails.total_taxes)}</Typography>
          </Box>
          <Box>
            <Typography variant="body2" color="text.secondary">
              Total Deductions
            </Typography>
            <Typography variant="body1">{fCurrency(payrollDetails.total_deductions)}</Typography>
          </Box>
          <Box>
            <Typography variant="body2" color="text.secondary">
              Total Net Pay
            </Typography>
            <Typography variant="body1">{fCurrency(payrollDetails.total_net_pay)}</Typography>
          </Box>
          <Box>
            <Typography variant="body2" color="text.secondary">
              Checks Count
            </Typography>
            <Typography variant="body1">{payrollDetails.checks_count}</Typography>
          </Box>
        </Box>
      </Card>

      <Card>
        <Box sx={{ p: 3, borderBottom: 1, borderColor: 'divider' }}>
          <Typography variant="h6">Payroll Line Items</Typography>
        </Box>
        <Scrollbar>
          <PayeeHistoryDetailTableView
            lineItems={flattenedLineItems}
            page={page}
            rowsPerPage={rowsPerPage}
            onPageChange={handlePageChange}
            onRowsPerPageChange={handleRowsPerPageChange}
          />
        </Scrollbar>
      </Card>
    </Container>
  );
}
