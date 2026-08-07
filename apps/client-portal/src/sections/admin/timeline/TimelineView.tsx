import _ from 'lodash';
import { useState, useEffect } from 'react';

import {
  Box,
  Alert,
  Stack,
  useTheme,
  Container,
  IconButton,
  Typography,
  CircularProgress,
} from '@mui/material';

import { paths } from 'src/routes/paths';
import { useRouter } from 'src/routes/hooks';

import { useTimelineRefetch } from 'src/hooks/useTimelineRefetch';

import { fDate } from 'src/utils/format-time';

import { useSelector } from 'src/redux/store';
import { useListPayeesQuery } from 'src/pages/admin/payees/api';
import { selectCurrentCompanyId } from 'src/redux/slice/selectors';
import {
  useGetPayrollRunQuery,
  useListPayrollRunsQuery,
  useSubmitPayrollRunMutation,
  useGetNewPayrollRunDetailsQuery,
} from 'src/pages/admin/payroll/api';

import { Iconify } from 'src/components/iconify';

import TimelineCard, { getDefaultConfig } from './TimelineCard';

import type { TimelineStep } from './TimelineCard';

interface TimelineViewProps {
  companyId: number;
  payrollRunId?: number;
}

const getReviewPayrollStatus = (payrollStatus: string | undefined) => {
  if (
    payrollStatus === 'pending' ||
    payrollStatus === 'processing' ||
    payrollStatus === 'paid' ||
    payrollStatus === 'partially_paid'
  ) {
    return 'completed';
  }
  if (!payrollStatus || payrollStatus === 'draft') {
    return 'in-progress';
  }
  return 'pending';
};

const getSubmittedToGreenroomStatus = (payrollStatus: string | undefined) => {
  if (
    payrollStatus === 'pending' ||
    payrollStatus === 'processing' ||
    payrollStatus === 'partially_paid' ||
    payrollStatus === 'paid'
  ) {
    return 'completed';
  }
  return 'pending';
};

const getGreenroomApprovalStatus = (payrollStatus: string | undefined) => {
  if (payrollStatus === 'processing' || payrollStatus === 'paid') {
    return 'completed';
  }
  if (payrollStatus === 'partially_paid') {
    return 'completed';
  }
  return 'pending';
};

const getPaymentsArrivedStatus = (payrollStatus: string | undefined) => {
  if (payrollStatus === 'partially_paid') {
    return 'in-progress';
  }
  if (payrollStatus === 'paid') {
    return 'completed';
  }
  return 'pending';
};

export default function TimelineView({ companyId, payrollRunId }: Readonly<TimelineViewProps>) {
  const theme = useTheme();
  const [submitPayroll] = useSubmitPayrollRunMutation();
  const router = useRouter();
  const currentCompanyId = useSelector(selectCurrentCompanyId);
  const [showAlert, setShowAlert] = useState(true);
  const [progress, setProgress] = useState(0);
  const { refetchAll } = useTimelineRefetch();

  useEffect(() => {
    refetchAll();
  }, [refetchAll]);

  useEffect(() => {
    const timer = setTimeout(() => {
      setShowAlert(false);
    }, 10000);

    const interval = setInterval(() => {
      setProgress((prev) => {
        if (prev >= 100) return 100;
        return prev + 1;
      });
    }, 100);

    return () => {
      clearTimeout(timer);
      clearInterval(interval);
    };
  }, []);

  const { data: payrollRuns } = useListPayrollRunsQuery({ companyId });
  const { data: currentPayroll } = useGetPayrollRunQuery(
    { companyId, payrollRunId: payrollRunId || 0 },
    { skip: !payrollRunId }
  );

  const { data: newPayrollRunDetailsResponse } = useGetNewPayrollRunDetailsQuery({
    companyId: currentCompanyId,
  });

  const processingDeadline = newPayrollRunDetailsResponse?.data?.payroll_run?.processing_deadline;

  const shouldShowAlert = () => {
    if (!processingDeadline) return false;

    const payrollRunStatus = getReviewPayrollStatus(payrollStatus);
    if (payrollRunStatus === 'completed') return false;

    const dueDate = new Date(processingDeadline);
    const today = new Date();
    const twoDaysBefore = new Date(dueDate);
    twoDaysBefore.setDate(dueDate.getDate() - 2);
    return today >= twoDaysBefore && today <= dueDate;
  };

  const { data: payeesData } = useListPayeesQuery(
    {
      company_id: currentCompanyId || 0,
    },
    { skip: !currentCompanyId }
  );

  const existingPayrollRun = _.find(payrollRuns, { status: 'draft' });

  const payrollPath = existingPayrollRun
    ? `${paths.company.payroll}/run_payroll?id=${existingPayrollRun.id}`
    : paths.company.payroll;

  const payrollStatus = currentPayroll?.status || _.first(payrollRuns)?.status;

  const payeesList = _.isArray(payeesData?.payees) ? payeesData.payees : [];
  interface Payee {
    payee_type?: string;
    onboarded?: boolean;
  }

  const onboardingLabels = _.values(
    _.reduce(
      payeesList,
      (
        acc: Record<string, { type: string; onboarded: number; notOnboarded: number }>,
        payee: Payee
      ) => {
        const type = payee.payee_type?.toLowerCase() || 'employee';
        const plural = type === 'employee' ? 'employees' : `${type}s`;

        const existing = acc[plural] || { type: plural, onboarded: 0, notOnboarded: 0 };

        return {
          ...acc,
          [plural]: {
            ...existing,
            [payee.onboarded ? 'onboarded' : 'notOnboarded']:
              existing[payee.onboarded ? 'onboarded' : 'notOnboarded'] + 1,
          },
        };
      },
      {}
    )
  );

  const payrollRunStatus = getReviewPayrollStatus(payrollStatus);

  const steps: TimelineStep[] = [
    {
      title: 'Payee Onboarding',
      status: 'completed',
      description:
        'All required payees have successfully completed onboarding including tax forms, union information, and payment setup',
      onboardingLabels,
    },
    {
      title: 'Payroll Run',
      status: payrollRunStatus,
      description:
        'Payroll calculations completed including gross pay, union dues, taxes, and net pay',
      actionLabel: 'Run Payroll',
      dueDate:
        payrollRunStatus === 'completed'
          ? undefined
          : newPayrollRunDetailsResponse?.data?.payroll_run?.processing_deadline,
    },
    {
      title: 'Submitted to Greenroom',
      status: getSubmittedToGreenroomStatus(payrollStatus),
      description:
        'Payroll formally submitted to Greenroom for internal review and compliance checks',
    },
    {
      title: 'Greenroom Approval',
      status: getGreenroomApprovalStatus(payrollStatus),
      description:
        'Greenroom has reviewed and approved the payroll with all compliance validations complete',
    },
    {
      title: 'Payments Arrived',
      status: getPaymentsArrivedStatus(payrollStatus),
      description: 'Payments successfully disbursed and received by all payees',
    },
  ];

  const handleStepAction = async (index: number, step: TimelineStep) => {
    if (step.title === 'Payroll Run') {
      router.push(payrollPath);
    } else if (step.title === 'Submit payroll') {
      const runId = payrollRunId || existingPayrollRun?.id;

      if (runId) {
        try {
          await submitPayroll({
            companyId,
            payrollRunId: Number(runId),
          }).unwrap();
        } catch (error) {
          console.error('Failed to submit payroll:', error);
        }
      }
    }
  };

  return (
    <Container maxWidth="xl" sx={{ mt: 6, mb: 6 }}>
      <Box sx={{ maxWidth: 1200, mx: 'auto', px: 4 }}>
        <Stack spacing={4}>
          <Box sx={{ position: 'relative' }}>
            {showAlert && shouldShowAlert() && (
              <Alert
                severity="warning"
                action={
                  <IconButton
                    size="small"
                    onClick={() => setShowAlert(false)}
                    sx={{ position: 'relative' }}
                  >
                    <CircularProgress
                      variant="determinate"
                      value={progress}
                      size={24}
                      sx={{
                        position: 'absolute',
                        color: theme.palette.warning.main,
                      }}
                    />
                    <Iconify icon="solar:close-circle-bold" />
                  </IconButton>
                }
                sx={{ mb: 2, ml: 8 }}
              >
                <Typography variant="subtitle2" gutterBottom>
                  Payroll has not been completed for the upcoming payday on{' '}
                  {fDate(newPayrollRunDetailsResponse?.data?.payroll_run?.processing_deadline)}.
                </Typography>
                <Typography variant="body2">
                  Kindly process payroll at the earliest to avoid payment delays.
                </Typography>
              </Alert>
            )}
            {steps.map((step, idx) => (
              <TimelineCard
                key={step.title}
                step={step}
                index={idx}
                isLast={idx === steps.length - 1}
                config={getDefaultConfig(theme)}
                onAction={handleStepAction}
              />
            ))}
          </Box>
        </Stack>
      </Box>
    </Container>
  );
}
