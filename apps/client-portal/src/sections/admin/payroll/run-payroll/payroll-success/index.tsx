import type { PayrollOverViewResponse } from 'src/pages/admin/payroll/types';

import { useMemo, useState, useEffect, useCallback } from 'react';

import { Card, useTheme, Container, Typography } from '@mui/material';

import { useRouter, useSearchParams } from 'src/routes/hooks';

import { useSelector } from 'src/redux/store';
import { selectCurrentCompanyId } from 'src/redux/slice/selectors';
import { useOverallPayrollSummaryQuery } from 'src/pages/admin/payroll/api';

import {
  PayrollSuccessSkeleton,
  PayrollSuccessErrorState,
  PayrollSuccessDetailView,
  PayrollSuccessSummaryView,
  PayrollSuccessSummaryCards,
} from './components';

interface CategoryData {
  name: string;
  percentage: string;
  color: string;
}

export const PayrollSuccessSection = () => {
  const theme = useTheme();
  const companyId = useSelector(selectCurrentCompanyId);
  const searchParams = useSearchParams();
  const router = useRouter();
  const payrollRunId = searchParams.get('id');
  const [showDetailView, setShowDetailView] = useState(
    () => searchParams.get('view') === 'full_report'
  );

  const isValidPayrollRunId = useMemo(() => {
    const id = Number.parseInt(payrollRunId || '0', 10);
    return !Number.isNaN(id) && id > 0;
  }, [payrollRunId]);

  const {
    data: summaryData,
    isLoading,
    isError,
  } = useOverallPayrollSummaryQuery(
    {
      companyId,
      payrollRunId: Number.parseInt(payrollRunId || '0', 10),
    },
    { skip: !companyId || !isValidPayrollRunId }
  );

  const payrollRun = useMemo(() => summaryData?.data.payroll_run, [summaryData]);
  const overallSummary = useMemo(() => summaryData?.data.overall_summary, [summaryData]);
  const { grand_totals: grandTotals } =
    overallSummary || ({} as PayrollOverViewResponse['data']['overall_summary']);

  const totalPayrollAmount = grandTotals?.total_payroll || 0;
  const totalNetPays = grandTotals?.total_net_pay?.total || 0;
  const totalTaxes = grandTotals?.total_taxes?.total || 0;
  const totalBenefits = grandTotals?.total_benefits?.total || 0;
  const totalDeductions = grandTotals?.deductions?.total || 0;
  const totalAllowances = grandTotals?.total_allowances?.total || 0;
  const totalReimbursements = grandTotals?.total_reimbursements?.total || 0;
  const greenroomFee = grandTotals?.green_room?.total || 0;
  const postageFee = grandTotals?.postage?.total || 0;

  const categories: CategoryData[] = useMemo(() => {
    const calculatePercentage = (value: number): string => {
      if (!totalPayrollAmount || totalPayrollAmount === 0) return '0.00';
      return ((value / totalPayrollAmount) * 100).toFixed(2);
    };

    return [
      {
        name: 'Total Net Pays',
        percentage: calculatePercentage(totalNetPays),
        color: theme.palette.info.main,
      },
      {
        name: 'Total Taxes',
        percentage: calculatePercentage(totalTaxes),
        color: theme.palette.warning.main,
      },
      {
        name: 'Total Reimbursements',
        percentage: calculatePercentage(totalReimbursements),
        color: theme.palette.secondary.light,
      },
      {
        name: 'Total Allowances',
        percentage: calculatePercentage(totalAllowances),
        color: theme.palette.secondary.dark,
      },
      {
        name: 'Total Benefits',
        percentage: calculatePercentage(totalBenefits),
        color: theme.palette.error.dark,
      },
      {
        name: 'Total Deductions',
        percentage: calculatePercentage(totalDeductions),
        color: theme.palette.warning.dark,
      },
      {
        name: 'Greenroom Fee',
        percentage: calculatePercentage(greenroomFee),
        color: theme.palette.info.dark,
      },
      {
        name: 'Postage',
        percentage: calculatePercentage(postageFee),
        color: theme.palette.success.main,
      },
    ];
  }, [
    totalPayrollAmount,
    totalNetPays,
    totalTaxes,
    totalReimbursements,
    totalAllowances,
    totalBenefits,
    totalDeductions,
    greenroomFee,
    postageFee,
    theme.palette,
  ]);

  const onBack = useCallback(() => {
    const newParams = new URLSearchParams(searchParams);
    newParams.delete('view');
    const newUrl = newParams.toString() ? `?${newParams.toString()}` : globalThis.location.pathname;
    router.push(newUrl);
    setShowDetailView(false);
  }, [searchParams, router]);

  const onViewDetails = useCallback(() => {
    const newParams = new URLSearchParams(searchParams);
    newParams.set('view', 'full_report');
    router.push(`?${newParams.toString()}`);
    setShowDetailView(true);
  }, [searchParams, router]);

  useEffect(() => {
    if (!searchParams.get('view')) {
      setShowDetailView(false);
      return;
    }
    if (searchParams.get('view') === 'full_report') {
      setShowDetailView(true);
    }
  }, [searchParams]);

  if (isLoading) {
    return <PayrollSuccessSkeleton />;
  }

  if (isError || !payrollRun) {
    return <PayrollSuccessErrorState isError={isError} />;
  }

  return (
    <Container maxWidth="xl">
      <Card sx={{ p: { xs: 2, sm: 3, md: 4 }, bgcolor: '#f8f9fa' }}>
        <Typography variant="h4" sx={{ fontWeight: 700, mb: 1 }}>
          Submit Payroll
        </Typography>

        <PayrollSuccessSummaryCards
          totalPayrollAmount={totalPayrollAmount}
          payrollRun={payrollRun}
        />

        {showDetailView ? (
          <PayrollSuccessDetailView grandTotals={grandTotals} onBack={onBack} />
        ) : (
          <PayrollSuccessSummaryView categories={categories} onViewDetails={onViewDetails} />
        )}
      </Card>
    </Container>
  );
};
