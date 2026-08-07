import type { ReactNode } from 'react';

import _ from 'lodash';
import { useState, useEffect, forwardRef, useImperativeHandle } from 'react';

import { LoadingButton } from '@mui/lab';
import { Box, Card, Chip, Stack, Button, Container, Typography } from '@mui/material';

import { usePayrollStepper } from 'src/hooks/usePayrollStepper';

import { fDate } from 'src/utils/format-time';

import { useSelector } from 'src/redux/store';
import { selectCurrentCompanyId } from 'src/redux/slice/selectors';
import { useGetPayrollRunQuery, useGetUnionSummaryQuery } from 'src/pages/admin/payroll/api';

import { Iconify } from 'src/components/iconify';
import { SplashScreen } from 'src/components/loading-screen';

import { formatPayPeriod, formatFrequency } from '../utils';

interface PayrollStepLayoutProps {
  children: ReactNode;
  title: string;
  actionButtonText?: string;
  onActionButtonClick?: () => void;
  onNext?: () => Promise<void> | void;
}

interface PayrollStepLayoutRef extends HTMLDivElement {}

// Common styles
const chipBaseStyles = {
  height: 32,
  px: 1,
  display: 'flex',
  alignItems: 'center',
  '& .MuiChip-label': {
    fontWeight: 600,
    fontSize: '0.8125rem',
    px: 0.75,
    display: 'flex',
    alignItems: 'center',
  },
  '& .MuiChip-icon': {
    ml: 0.75,
    mr: 0.5,
  },
  borderRadius: 1.5,
  border: '1px solid',
};

const buttonBaseStyles = {
  px: 3,
  py: 1.5,
  borderRadius: 2,
  fontWeight: 600,
  fontSize: '0.875rem',
  textTransform: 'none',
  whiteSpace: 'nowrap',
  minHeight: 40,
  boxShadow: '0 3px 12px rgba(0,0,0,0.12)',
  '&:hover': {
    boxShadow: '0 6px 20px rgba(0,0,0,0.15)',
    transform: 'translateY(-2px)',
  },
  '&:active': {
    transform: 'translateY(0px)',
  },
  transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
};

export const PayrollStepLayout = forwardRef<PayrollStepLayoutRef, PayrollStepLayoutProps>(
  ({ children, title, actionButtonText, onActionButtonClick, onNext }, ref) => {
    const { activeStep, handleBack, handleNext, steps, payrollRunId, currentStep, currentTab } =
      usePayrollStepper();
    const currentCompanyId = useSelector(selectCurrentCompanyId);
    const [cardHeight, setCardHeight] = useState('calc(100vh - 64px)');

    const { data: payrollRun, isLoading: isGettingPayrollRun } = useGetPayrollRunQuery(
      { companyId: currentCompanyId, payrollRunId: Number(payrollRunId) },
      { skip: !currentCompanyId || !payrollRunId }
    );

    const { data: unionReportsResponse } = useGetUnionSummaryQuery(
      { companyId: currentCompanyId, payrollRunId: Number(payrollRunId) },
      { skip: !currentCompanyId || !payrollRunId || currentStep !== 'review' }
    );

    const hasUnsubmittedUnions =
      unionReportsResponse?.data?.union_summary?.some((item) => item.union.status === 'draft') ??
      false;

    const isFirstStep = activeStep === 0;
    const isLastStep = activeStep === steps.length - 1;

    useEffect(() => {
      const updateCardHeight = () => {
        const appHeader = document.querySelector('[data-testid="app-header"]');
        if (appHeader) {
          const headerHeight = appHeader.getBoundingClientRect().height;
          // Container padding: p: { xs: 0.5, md: 1 } = 8px mobile, 16px desktop
          const containerPadding = window.innerWidth < 900 ? 8 : 16;
          setCardHeight(`calc(100vh - ${headerHeight + containerPadding}px)`);
        }
      };

      updateCardHeight();
      globalThis.addEventListener('resize', updateCardHeight);
      return () => globalThis.removeEventListener('resize', updateCardHeight);
    }, []);

    useImperativeHandle(ref, () => ({
      ...(document.querySelector('.payroll-step-layout') as HTMLDivElement),
    }));

    if (isGettingPayrollRun) {
      return <SplashScreen />;
    }

    return (
      <Container
        maxWidth={false}
        disableGutters
        ref={ref}
        data-testid="payroll-step-layout"
        className="payroll-step-layout"
      >
        <Box sx={{ height: '100%', p: { xs: 0.5, md: 1 } }}>
          <Card
            sx={{
              p: 0,
              m: 0,
              display: 'flex',
              flexDirection: 'column',
              height: cardHeight,
              borderRadius: 2,
              boxShadow: '0 4px 16px rgba(0,0,0,0.06)',
              border: '1px solid',
              borderColor: 'grey.200',
            }}
          >
            {payrollRun && (
              <Box
                data-testid="payroll-step-header"
                className="payroll-step-header"
                sx={{ p: { xs: 1, md: 1.5 } }}
              >
                <Card
                  sx={{
                    p: { xs: 1, md: 1.5 },
                    bgcolor: 'background.neutral',
                    borderRadius: 1.5,
                    border: '1px solid',
                    borderColor: 'grey.300',
                    boxShadow: 'none',
                  }}
                >
                  <Box>
                    <Box
                      sx={{
                        display: 'flex',
                        flexDirection: { xs: 'column', md: 'row' },
                        justifyContent: 'space-between',
                        alignItems: { xs: 'flex-start', md: 'center' },
                        gap: { xs: 2, md: 0 },
                      }}
                    >
                      <Box sx={{ flex: 1 }}>
                        <Typography
                          variant="h5"
                          sx={{
                            fontWeight: 800,
                            background:
                              'linear-gradient(135deg, #1976d2 0%, #42a5f5 50%, #64b5f6 100%)',
                            backgroundClip: 'text',
                            WebkitBackgroundClip: 'text',
                            WebkitTextFillColor: 'transparent',
                            letterSpacing: '-0.02em',
                            textShadow: '0 2px 4px rgba(25, 118, 210, 0.1)',
                            position: 'relative',
                          }}
                        >
                          {title}
                        </Typography>

                        <Box
                          sx={{
                            display: 'flex',
                            gap: { xs: 0.5, md: 1 },
                            flexWrap: 'wrap',
                            mt: 0.5,
                          }}
                        >
                          <Chip
                            icon={
                              <Iconify icon="solar:document-text-bold" width={16} height={16} />
                            }
                            label={`Type: ${_.startCase(payrollRun.payroll_type)} Payroll`}
                            variant="soft"
                            color="warning"
                            sx={{
                              ...chipBaseStyles,
                              height: { xs: 28, md: 32 },
                              fontSize: { xs: '0.75rem', md: '0.8125rem' },
                              bgcolor: 'warning.lighter',
                              borderColor: 'warning.main',
                              color: 'warning.dark',
                            }}
                          />
                          <Chip
                            icon={<Iconify icon="solar:clock-circle-bold" width={16} height={16} />}
                            label={`Pay Frequency: ${formatFrequency(payrollRun.frequency)}`}
                            variant="soft"
                            color="info"
                            sx={{
                              ...chipBaseStyles,
                              height: { xs: 28, md: 32 },
                              fontSize: { xs: '0.75rem', md: '0.8125rem' },
                              bgcolor: 'info.lighter',
                              borderColor: 'info.main',
                              color: 'info.dark',
                            }}
                          />
                          <Chip
                            icon={<Iconify icon="heroicons:calendar-days" width={16} height={16} />}
                            label={`Pay Period: ${formatPayPeriod(payrollRun.period_start, payrollRun.period_end)}`}
                            variant="soft"
                            color="primary"
                            sx={{
                              ...chipBaseStyles,
                              height: { xs: 28, md: 32 },
                              fontSize: { xs: '0.75rem', md: '0.8125rem' },
                              bgcolor: 'primary.lighter',
                              borderColor: 'primary.main',
                              color: 'primary.dark',
                            }}
                          />
                          <Chip
                            icon={<Iconify icon="solar:check-circle-bold" width={16} height={16} />}
                            label={`Check Date: ${fDate(payrollRun.pay_date, 'ddd. MMM DD, YYYY')}`}
                            variant="soft"
                            color="success"
                            sx={{
                              ...chipBaseStyles,
                              height: { xs: 28, md: 32 },
                              fontSize: { xs: '0.75rem', md: '0.8125rem' },
                              bgcolor: 'success.lighter',
                              borderColor: 'success.main',
                              color: 'success.dark',
                            }}
                          />
                        </Box>
                      </Box>

                      {actionButtonText && onActionButtonClick && (
                        <Box sx={{ alignSelf: { xs: 'stretch', md: 'center' } }}>
                          <Button
                            variant="contained"
                            onClick={onActionButtonClick}
                            startIcon={
                              <Iconify icon="solar:add-circle-bold" width={18} height={18} />
                            }
                            sx={{
                              ...buttonBaseStyles,
                              width: { xs: '100%', md: 'auto' },
                              px: { xs: 2, md: 3 },
                              py: { xs: 1.25, md: 1.5 },
                              fontSize: { xs: '0.8125rem', md: '0.875rem' },
                              minHeight: { xs: 36, md: 40 },
                              bgcolor: 'primary.main',
                              '&:hover': {
                                ...buttonBaseStyles['&:hover'],
                                bgcolor: 'primary.dark',
                              },
                            }}
                          >
                            {actionButtonText}
                          </Button>
                        </Box>
                      )}
                    </Box>
                  </Box>
                </Card>
              </Box>
            )}

            <Box
              sx={{
                flex: 1,
                overflow: 'auto',
                p: { xs: 1, md: 1.5 },
                display: 'flex',
                flexDirection: 'column',
              }}
            >
              {children}
            </Box>

            <Box
              data-testid="payroll-step-footer"
              className="payroll-step-footer"
              sx={{
                display: 'flex',
                flexDirection: { xs: 'column', sm: 'row' },
                justifyContent: 'space-between',
                alignItems: { xs: 'stretch', sm: 'center' },
                gap: { xs: 1, sm: 0 },
                p: { xs: 0.25, md: 0.5 },
                pt: 0.25,
                borderTop: '1px solid',
                borderColor: 'grey.200',
                bgcolor: 'background.paper',
                borderBottomLeftRadius: 2,
                borderBottomRightRadius: 2,
              }}
            >
              <Button
                variant="outlined"
                onClick={handleBack}
                disabled={isFirstStep}
                startIcon={<Iconify icon="eva:arrow-ios-back-fill" width={16} height={16} />}
                sx={{
                  ...buttonBaseStyles,
                  width: { xs: '100%', sm: 'auto' },
                  height: { xs: 32, sm: 36 },
                  borderWidth: 2,
                  borderColor: 'grey.300',
                  color: 'text.primary',
                  bgcolor: 'background.paper',
                  '&:hover': {
                    ...buttonBaseStyles['&:hover'],
                    borderColor: 'grey.400',
                    bgcolor: 'grey.50',
                  },
                }}
              >
                Back
              </Button>

              <Stack sx={{ alignItems: { xs: 'stretch', sm: 'flex-end' } }}>
                {currentStep === 'review' &&
                  currentTab === 'union-reports' &&
                  hasUnsubmittedUnions && (
                    <Typography
                      variant="body2"
                      sx={{ color: 'error.main', fontWeight: 600, mb: { xs: 1, sm: 0 } }}
                    >
                      Submit all union reports to proceed.
                    </Typography>
                  )}
                <LoadingButton
                  variant="contained"
                  onClick={onNext || handleNext}
                  disabled={
                    currentStep === 'review' &&
                    currentTab === 'union-reports' &&
                    hasUnsubmittedUnions
                  }
                  endIcon={
                    isLastStep ? (
                      <Iconify icon="ic:round-done-all" width={16} height={16} />
                    ) : (
                      <Iconify icon="eva:arrow-ios-forward-fill" width={16} height={16} />
                    )
                  }
                  sx={{
                    ...buttonBaseStyles,
                    width: { xs: '100%', sm: 'auto' },
                    height: { xs: 32, sm: 36 },
                    bgcolor: 'success.main',
                    '&:hover': {
                      ...buttonBaseStyles['&:hover'],
                      bgcolor: 'success.dark',
                    },
                  }}
                >
                  {isLastStep ? 'Finish Payroll' : 'Next'}
                </LoadingButton>
              </Stack>
            </Box>
          </Card>
        </Box>
      </Container>
    );
  }
);
