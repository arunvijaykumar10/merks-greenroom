import _ from 'lodash';
import { useEffect, forwardRef, useImperativeHandle } from 'react';

import { Box, Tab, Tabs, Card } from '@mui/material';

import { useRouter, useSearchParams } from 'src/routes/hooks';

import { useSelector } from 'src/redux/store';
import { useStepperSectionAction } from 'src/hooks';
import { selectCurrentCompanyId } from 'src/redux/slice/selectors';
import { useGetUnionSummaryQuery } from 'src/pages/admin/payroll/api';

import { UnionReportsSection } from './union-reports';
import { PayrollDetailsSection } from './payroll-details';
import { PayrollReviewPageSection } from './review-payroll-page';

interface PayrollReviewSectionRef {
  sectionAction: () => Promise<{ success: boolean }>;
}

const TABS = [
  { value: 'payroll-details', label: 'Payroll Details' },
  { value: 'union-reports', label: 'Union Reports' },
  { value: 'review-payroll-page', label: 'Payroll Overview' },
];

export const PayrollReviewSection = forwardRef<PayrollReviewSectionRef>((props, ref) => {
  const router = useRouter();
  const searchParams = useSearchParams();
  const currentTab = searchParams.get('reviewTab') || 'payroll-details';
  const currentCompanyId = useSelector(selectCurrentCompanyId);
  const payrollRunId = Number(searchParams.get('id'));

  const { data: unionReportsResponse } = useGetUnionSummaryQuery(
    { companyId: currentCompanyId, payrollRunId },
    { skip: !currentCompanyId || !payrollRunId }
  );

  const hasUnsubmittedUnions =
    unionReportsResponse?.data?.union_summary?.some((item) => item.union.status === 'draft') ??
    false;

  // Set initial tab if not present
  useEffect(() => {
    if (!searchParams.get('reviewTab')) {
      const newParams = new URLSearchParams(searchParams);
      newParams.set('reviewTab', 'payroll-details');
      router.replace(`?${newParams.toString()}`);
    }
  }, [searchParams, router]);

  const handleSectionAction = async (): Promise<{ success: boolean }> => {
    const currentIndex = _.findIndex(TABS, (tab) => tab.value === currentTab);

    // If not on last tab, move to next tab within review section
    if (currentIndex < TABS.length - 1) {
      const nextTab = TABS[currentIndex + 1].value;
      const newParams = new URLSearchParams(searchParams);
      newParams.set('reviewTab', nextTab);
      router.replace(`?${newParams.toString()}`);
      return { success: false }; // Stay in review section
    }

    // On last tab, clean up and allow moving to next section
    const newParams = new URLSearchParams(searchParams);
    newParams.delete('reviewTab');
    router.replace(`?${newParams.toString()}`);
    return { success: true };
  };

  useStepperSectionAction('payroll', 'review', handleSectionAction);

  useImperativeHandle(ref, () => ({
    sectionAction: handleSectionAction,
  }));

  const handleTabChange = (event: React.SyntheticEvent, newValue: string) => {
    // Prevent navigation to payroll overview if unions are not submitted
    if (newValue === 'review-payroll-page' && hasUnsubmittedUnions) {
      return;
    }

    const newParams = new URLSearchParams(searchParams);
    newParams.set('reviewTab', newValue);
    router.push(`?${newParams.toString()}`);
  };

  const renderTabContent = () => {
    switch (currentTab) {
      case 'payroll-details':
        return <PayrollDetailsSection />;
      case 'union-reports':
        return <UnionReportsSection />;
      case 'review-payroll-page':
        return <PayrollReviewPageSection />;
      default:
        return <PayrollDetailsSection />;
    }
  };

  return (
    <Card
      data-testid="payroll-summary-section"
      sx={{
        display: 'flex',
        flexDirection: 'column',
        flex: 1,
        borderRadius: 2,
        boxShadow: '0 4px 12px rgba(0,0,0,0.1)',
        overflow: 'hidden',
      }}
    >
      <Box
        data-testid="payroll-summary-tabs"
        sx={{
          flexShrink: 0,
          bgcolor: 'background.paper',
          borderBottom: 1,
          borderColor: 'divider',
          boxShadow: '0 2px 8px rgba(0,0,0,0.08)',
        }}
      >
        <Tabs
          value={currentTab}
          onChange={handleTabChange}
          variant="fullWidth"
          sx={{
            '& .MuiTab-root': {
              fontWeight: 600,
              fontSize: '0.95rem',
              textTransform: 'none',
              color: 'text.secondary',
              '&.Mui-selected': {
                color: 'primary.main',
                fontWeight: 700,
              },
              '&.Mui-disabled': {
                color: 'text.disabled',
                opacity: 0.5,
              },
            },
            '& .MuiTabs-indicator': {
              height: 3,
              borderRadius: '3px 3px 0 0',
            },
          }}
        >
          {_.map(TABS, (tab) => (
            <Tab
              key={tab.value}
              label={tab.label}
              value={tab.value}
              disabled={tab.value === 'review-payroll-page' && hasUnsubmittedUnions}
            />
          ))}
        </Tabs>
      </Box>

      <Box sx={{ flex: 1, overflow: 'auto', p: 1 }}>{renderTabContent()}</Box>
    </Card>
  );
});
