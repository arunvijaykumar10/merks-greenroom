import { Box, Card, Stack, Typography, CardContent } from '@mui/material';

import { useSearchParams } from 'src/routes/hooks';

import { fDate } from 'src/utils/format-time';
import { fCurrency } from 'src/utils/format-number';

import { useSelector } from 'src/redux/store';
import { selectCurrentCompanyId } from 'src/redux/slice/selectors';
import { useOverallPayrollSummaryQuery } from 'src/pages/admin/payroll/api';

import { EmptyContent } from 'src/components/empty-content';
import { LabelWithIcon } from 'src/components/LabelWithIcon';

import { PayrollReviewPageSkeleton, PayrollReviewPaymentBreakdown } from './components';

export const PayrollReviewPageSection = () => {
  const currentCompanyId = useSelector(selectCurrentCompanyId);

  const searchParams = useSearchParams();
  const payrollRunId = searchParams.get('id');

  const {
    data: overallSummaryResponse,
    isLoading,
    error,
  } = useOverallPayrollSummaryQuery(
    { payrollRunId: Number(payrollRunId), companyId: currentCompanyId },
    {
      skip: !payrollRunId || !currentCompanyId,
    }
  );

  if (isLoading) {
    return <PayrollReviewPageSkeleton />;
  }

  if (!overallSummaryResponse?.data || error) {
    return (
      <Box sx={{ p: 3 }}>
        <Typography variant="h4" gutterBottom>
          Payroll Overview
        </Typography>
        <EmptyContent
          filled
          title="No Payroll Data"
          description="No payroll information is available for this period."
          sx={{ py: 10 }}
        />
      </Box>
    );
  }

  const { payroll_run, total_overall_summary, overall_summary } = overallSummaryResponse.data;

  const { grand_totals } = overall_summary;

  return (
    <Box sx={{ px: 4, py: 2 }}>
      <Box sx={{ mb: 2 }}>
        <Typography variant="h4" fontWeight={600} gutterBottom>
          Payroll Overview
        </Typography>
        <Typography variant="h6" sx={{ lineHeight: 1.6 }}>
          Please spend a moment reviewing your work - we&apos;ll debit funds after you submit
          payroll. Or, download a full summary now. To pay your team on the pay date below, submit
          payroll by {fDate(payroll_run.period_end, 'ddd. MMM DD, YYYY')}.
        </Typography>
      </Box>

      <Card sx={{ mb: 3, boxShadow: 3, borderRadius: 2 }}>
        <CardContent sx={{ p: 4 }}>
          <Stack direction="row" alignItems="center" spacing={2} sx={{ mb: 4 }}>
            <Typography variant="body1" fontWeight={500}>
              Will debit from your
            </Typography>
            <Box sx={{ minWidth: 250 }}>
              <Typography
                variant="body1"
                sx={{
                  border: '2px solid',
                  borderColor: 'primary.main',
                  borderRadius: 2,
                  px: 2,
                  py: 1.5,
                  bgcolor: 'primary.50',
                  fontWeight: 600,
                  textAlign: 'center',
                }}
              >
                Debit Account ({total_overall_summary.debit_account})
              </Typography>
            </Box>
          </Stack>

          <Box
            sx={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
              gap: 3,
              alignItems: 'flex-start',
            }}
          >
            <Box
              sx={{
                textAlign: 'left',
              }}
            >
              <Typography variant="h4" sx={{ fontWeight: 700, mb: 1 }}>
                {fCurrency(total_overall_summary.total_payroll)}
              </Typography>
              <Typography variant="h5" fontWeight={700}>
                <LabelWithIcon
                  label="Total Payroll"
                  showIcon
                  title="Total Payroll Cost to Company is calculated as the sum of Total Net Pay, Total Taxes (including both Employer and Employee contributions), Total Benefits, Total Deductions, Postage, and GreenRoom Fee."
                />
              </Typography>
            </Box>

            <Box
              sx={{
                textAlign: 'left',
              }}
            >
              <Typography variant="h4" sx={{ fontWeight: 700, mb: 1 }}>
                {fCurrency(total_overall_summary.debit_amount)}
              </Typography>
              <Typography variant="h5" fontWeight={600}>
                Debit Amount
              </Typography>
            </Box>

            <Box
              sx={{
                textAlign: 'left',
              }}
            >
              <Typography variant="h4" sx={{ fontWeight: 700, mb: 1 }}>
                {fCurrency(total_overall_summary.checks_issued)}
              </Typography>
              <Typography variant="h5" fontWeight={600}>
                Checks Issued
              </Typography>
            </Box>

            <Box
              sx={{
                textAlign: 'left',
              }}
            >
              <Typography variant="h4" sx={{ fontWeight: 700, mb: 1 }}>
                {fDate(payroll_run.payday, 'ddd. MMM DD, YYYY')}
              </Typography>
              <Typography variant="h5" fontWeight={600}>
                Debit Date
              </Typography>
            </Box>
          </Box>
        </CardContent>
      </Card>

      <PayrollReviewPaymentBreakdown grandTotals={grand_totals} />
    </Box>
  );
};
