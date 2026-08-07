import type { SummaryData } from 'src/pages/admin/reports/types';

import dayjs from 'dayjs';
import { useMemo } from 'react';
import { add, map, capitalize } from 'lodash';

import { Box, Card, Stack, Button, Divider, Typography } from '@mui/material';

import { fDate } from 'src/utils/format-time';
import { fCurrency } from 'src/utils/format-number';

import { useSelector } from 'src/redux/store';
import { useGetConsolidatedReportQuery } from 'src/pages/admin/reports/api';

import { Form } from 'src/components/hook-form';
import { EmptyContent } from 'src/components/empty-content';
import { SplashScreen } from 'src/components/loading-screen';

import { useDateRangeForm } from './hooks/useDateRangeForm';
import { calculateSummaryData } from './utils/summaryCalculations';

// ----------------------------------------------------------------------

interface ReportSectionProps {
  title: string;
  rows: { name: string; amount: string; key?: string }[];
  total: string;
}

function ReportSection({ title, rows, total }: Readonly<ReportSectionProps>) {
  return (
    <Card variant="outlined" sx={{ p: 3 }}>
      <Typography variant="h6" sx={{ mb: 2 }}>
        {title}
      </Typography>

      <Stack spacing={1.5}>
        {rows.map((row, index) => (
          <Stack
            key={row.key || `${row.name}-${index}`}
            direction="row"
            justifyContent="space-between"
          >
            <Typography variant="body2" color="text.secondary">
              <strong>{row.name}</strong>
            </Typography>
            <Typography variant="body2">{row.amount}</Typography>
          </Stack>
        ))}
      </Stack>

      <Divider sx={{ my: 2 }} />

      <Stack direction="row" justifyContent="space-between">
        <Typography variant="subtitle2">Total</Typography>
        <Typography variant="subtitle2">{total}</Typography>
      </Stack>
    </Card>
  );
}

// ----------------------------------------------------------------------

interface CompanySummaryTabProps {
  readonly dateRange: {
    readonly startDate: Date;
    readonly endDate: Date;
    readonly reportId: string;
  };
  readonly onNext?: () => void;
  readonly onBack?: () => void;
  readonly hideHeader?: boolean;
  readonly hideNavigation?: boolean;
}

export default function CompanySummaryTab({
  dateRange,
  onNext,
  onBack,
  hideHeader = false,
  hideNavigation = false,
}: Readonly<CompanySummaryTabProps>) {
  const { methods } = useDateRangeForm();

  const company = useSelector((state) => state.app.company);
  const companyId = company?.id;
  const effectiveStartDate = dateRange.startDate;
  const effectiveEndDate = dateRange.endDate;
  const { data: reportData, isLoading } = useGetConsolidatedReportQuery(
    {
      companyId: Number(companyId),
      report_start_date: effectiveStartDate ? dayjs(effectiveStartDate).format('YYYY-MM-DD') : '',
      report_end_date: effectiveEndDate ? dayjs(effectiveEndDate).format('YYYY-MM-DD') : '',
    },
    {
      skip: !companyId,
    }
  );

  const summaryData: SummaryData = useMemo(() => {
    if (!reportData?.summary) {
      return {
        totalWages: 0,
        totalPayees: 0,
        totalNetPay: 0,
        wagesByType: { employees: 0, loanouts: 0, vendors: 0, contractors: 0, bills: 0 },
        employeeTaxes: [],
        unionBenefits: [],
        additions: [],
        deductions: [],
        handlingFees: [],
        totalEmployeeTaxes: 0,
        totalUnionBenefits: 0,
        totalAdditions: 0,
        totalDeductions: 0,
        totalHandlingFees: 0,
      };
    }

    const { summary } = reportData;

    // Use API's calculated totals from report_period
    const totalWages = reportData.report_period?.total_gross_wages || 0;
    const totalNetPay = reportData.report_period?.total_net_pay || 0;
    const totalPayees =
      (summary.employees?.count || 0) +
      (summary.loanouts?.count || 0) +
      (summary.contractors?.count || 0) +
      (summary.vendors?.count || 0) +
      (summary.bills?.count || 0);

    const {
      employeeTaxes,
      unionBenefits,
      additions,
      handlingFees,
      totalEmployeeTaxes,
      totalUnionBenefits,
      totalAdditions,
      totalHandlingFees,
    } = calculateSummaryData(summary);

    return {
      totalWages,
      totalPayees,
      totalNetPay,
      wagesByType: {
        employees: summary.employees?.wages?.total || 0,
        loanouts: summary.loanouts?.wages?.total || 0,
        vendors: summary.vendors?.items?.total || 0,
        contractors: summary.contractors?.items?.total || 0,
        bills: summary.bills?.items?.total || 0,
      },
      employeeTaxes,
      unionBenefits,
      additions,
      deductions: unionBenefits,
      handlingFees,
      totalEmployeeTaxes,
      totalUnionBenefits,
      totalAdditions,
      totalDeductions: totalUnionBenefits,
      totalHandlingFees,
    };
  }, [reportData]);

  return (
    <Form methods={methods}>
      <Stack spacing={3}>
        {!hideHeader && (
          <Stack direction="row" spacing={2} alignItems="center" justifyContent="space-between">
            <Stack direction="row" spacing={2} alignItems="center" />
            {!hideNavigation && (
              <Stack direction="row" spacing={1}>
                {onBack && (
                  <Button variant="outlined" onClick={onBack}>
                    Back
                  </Button>
                )}
                {onNext && (
                  <Button variant="contained" onClick={onNext}>
                    Next
                  </Button>
                )}
              </Stack>
            )}
          </Stack>
        )}

        <Card variant="outlined" sx={{ p: 3 }}>
          <Stack direction={{ xs: 'column', sm: 'row' }} spacing={3}>
            <Stack spacing={1} flex={1}>
              <Box>
                <Typography variant="caption" color="text.secondary">
                  Production Name
                </Typography>
                <Typography variant="subtitle1" fontWeight={600}>
                  {company?.name || 'N/A'}
                </Typography>
              </Box>
              <Box>
                <Typography variant="caption" color="text.secondary">
                  Production Type
                </Typography>
                <Typography variant="subtitle1" fontWeight={600}>
                  {capitalize(company?.company_type) || 'N/A'}
                </Typography>
              </Box>
            </Stack>
            <Stack spacing={1} flex={1}>
              <Box>
                <Typography variant="caption" color="text.secondary">
                  EIN
                </Typography>
                <Typography variant="subtitle1" fontWeight={600}>
                  {company?.fein || 'N/A'}
                </Typography>
              </Box>
              <Box>
                <Typography variant="caption" color="text.secondary">
                  Report Period
                </Typography>
                <Typography variant="subtitle1" fontWeight={600}>
                  {effectiveStartDate && effectiveEndDate
                    ? `${fDate(effectiveStartDate)} - ${fDate(effectiveEndDate)}`
                    : 'Select dates'}
                </Typography>
              </Box>
            </Stack>
          </Stack>
        </Card>

        <Card variant="outlined" sx={{ p: 3 }}>
          <Typography variant="h6" sx={{ mb: 2 }}>
            Summary Overview
          </Typography>
          <Stack direction={{ xs: 'column', md: 'row' }} spacing={3}>
            <Stack spacing={1} flex={1}>
              <Typography variant="body2" color="text.secondary">
                Total Payees
              </Typography>
              <Typography variant="h4">{summaryData.totalPayees}</Typography>
            </Stack>
            <Stack spacing={1} flex={1}>
              <Typography variant="body2" color="text.secondary">
                Total Gross Wages
              </Typography>
              <Typography variant="h4">{fCurrency(summaryData.totalWages)}</Typography>
            </Stack>
            <Stack spacing={1} flex={1}>
              <Typography variant="body2" color="text.secondary">
                Total Net Pay
              </Typography>
              <Typography variant="h4">{fCurrency(summaryData.totalNetPay)}</Typography>
            </Stack>
            <Stack spacing={1} flex={1}>
              <Typography variant="body2" color="text.secondary">
                Total Employer Costs
              </Typography>
              <Typography variant="h4">
                {fCurrency(
                  add(
                    add(summaryData.totalEmployeeTaxes, summaryData.totalUnionBenefits),
                    summaryData.totalHandlingFees
                  )
                )}
              </Typography>
            </Stack>
          </Stack>
        </Card>

        {(() => {
          if (isLoading) {
            return (
              <Card sx={{ py: 10 }}>
                <SplashScreen />
              </Card>
            );
          }

          if (
            reportData?.message ||
            !reportData?.summary ||
            ['processing', 'pending'].includes(reportData?.status || '')
          ) {
            return <EmptyContent filled title={reportData?.message} sx={{ py: 10 }} />;
          }

          return (
            <Stack spacing={3}>
              <Stack direction="column" spacing={3}>
                <Stack spacing={3} flex={1}>
                  <ReportSection
                    title="Payees"
                    rows={[
                      { name: 'Employee', amount: fCurrency(summaryData.wagesByType.employees) },
                      { name: 'Loan-Out', amount: fCurrency(summaryData.wagesByType.loanouts) },
                      {
                        name: 'Contractor/Vendor',
                        amount: fCurrency(
                          summaryData.wagesByType.contractors + summaryData.wagesByType.vendors
                        ),
                      },
                      { name: 'Bills', amount: fCurrency(summaryData.wagesByType.bills) },
                    ]}
                    total={fCurrency(summaryData.totalWages)}
                  />
                </Stack>

                <Stack spacing={3} flex={1}>
                  <ReportSection
                    title="Employer Fees"
                    rows={map(summaryData.employeeTaxes, (item) => ({
                      name: item.name,
                      amount: fCurrency(item.amount),
                    }))}
                    total={fCurrency(summaryData.totalEmployeeTaxes)}
                  />
                </Stack>

                {/* 3. Union Benefits */}
                <Stack spacing={3} flex={1}>
                  <ReportSection
                    title="Union Benefits"
                    rows={map(summaryData.unionBenefits, (item) => ({
                      name: item.name,
                      amount: fCurrency(item.amount),
                    }))}
                    total={fCurrency(summaryData.totalUnionBenefits)}
                  />
                </Stack>

                {/* 4. Miscellaneous */}
                <Stack spacing={3} flex={1}>
                  <ReportSection
                    title="Miscellaneous"
                    rows={map(summaryData.additions, (item) => ({
                      name: item.name,
                      amount: fCurrency(item.amount),
                    }))}
                    total={fCurrency(summaryData.totalAdditions)}
                  />
                </Stack>
              </Stack>
            </Stack>
          );
        })()}
      </Stack>
    </Form>
  );
}
