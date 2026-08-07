import dayjs from 'dayjs';
import { varAlpha } from 'minimal-shared/utils';
import { useMemo, useState, useEffect } from 'react';

import { Box, Tab, Card, Tabs, Stack, Button, Container, Typography } from '@mui/material';

import { useRouter } from 'src/routes/hooks';

import { fDate } from 'src/utils/format-time';

import { primary } from 'src/theme';

import { Iconify } from 'src/components/iconify';
import { EmptyContent } from 'src/components/empty-content';
import { ConfirmDialog } from 'src/components/custom-dialog';
import { SplashScreen } from 'src/components/loading-screen';
import { Form, RHFAutocomplete } from 'src/components/hook-form';

import { useAuthContext } from 'src/auth/hooks';

import PayrollHistory from './payroll-history';
import OtherPayrollOptions from './other-payrolls';
import { usePayrollData, usePayrollForm } from './shared/hooks';

import type { PayrollRunFormData } from './payrollRunSchema';

const TABS = [
  { label: 'Payroll history', value: 'history' },
  { label: 'Pay settings', value: 'settings' },
  { label: 'Other Payroll Options', value: 'options' },
] as const;

const PayrollView = () => {
  const [tab, setTab] = useState('history');
  const [openConfirmation, setOpenConfirmation] = useState<boolean>(false);

  const { currentCompany } = useAuthContext();
  const router = useRouter();

  const unionTransitionEffectiveStartDate = useMemo(
    () => currentCompany?.payroll_config?.start_date,
    [currentCompany]
  );

  const isCompanyUnionTransitionStable = useMemo(
    () => currentCompany?.union_transition_status === 'stable',
    [currentCompany]
  );

  const { payPeriods, payday, isLoadingPayroll, draftPayrollId, isLoadingPayrolls } =
    usePayrollData();
  const { methods, onSubmit, isCreating, selectedpayPeriod } = usePayrollForm();
  const { handleSubmit, setValue } = methods;

  const validationMessage = useMemo(() => {
    const transitionStartDate = dayjs(unionTransitionEffectiveStartDate);
    const selectedStartDate = dayjs(selectedpayPeriod?.value?.period_start);
    if (
      !isCompanyUnionTransitionStable &&
      (selectedStartDate.isAfter(transitionStartDate) ||
        selectedStartDate.isSame(transitionStartDate))
    ) {
      return `Cannot run payroll during union transition. Please acknowledge all payees for the selected pay period.`;
    }
    return '';
  }, [unionTransitionEffectiveStartDate, selectedpayPeriod, isCompanyUnionTransitionStable]);

  useEffect(() => {
    if (payPeriods.length > 0) {
      setValue('payPeriod', payPeriods[0]);
    }
  }, [payPeriods, setValue]);

  const handleCreatePayroll = () => {
    setOpenConfirmation(true);
  };

  const handleConfirmSubmit = async (data: PayrollRunFormData) => {
    try {
      const payrollId = await onSubmit();
      if (payrollId) {
        router.push(`/payroll/run_payroll?id=${payrollId}`);
      }
    } catch (error) {
      console.error('Failed to create payroll:', error);
    } finally {
      setOpenConfirmation(false);
    }
  };

  const isDisableRunPayroll = useMemo(
    () => isCreating || !!validationMessage,
    [isCreating, validationMessage]
  );

  useEffect(() => {
    if (draftPayrollId && !isLoadingPayrolls) {
      router.push(`/payroll/run_payroll?id=${draftPayrollId}`);
    }
  }, [draftPayrollId, router, isLoadingPayrolls]);

  if (isCreating || isLoadingPayroll) return <SplashScreen />;

  return (
    <Form methods={methods} onSubmit={handleSubmit(onSubmit)}>
      <Container maxWidth="xl" sx={{ mt: 4, mb: 4 }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
          <Iconify icon="solar:wad-of-money-bold" color={primary.main} width={30} />
          <Typography variant="h3" component="h1">
            Payroll
          </Typography>
        </Box>

        <Stack spacing={4}>
          <Box
            sx={{
              backgroundColor: '#F0F4FF',
              p: 3,
              borderRadius: 2,
            }}
          >
            <Stack spacing={1}>
              <Typography variant="subtitle1" fontWeight="medium">
                Run New Payroll
              </Typography>
              <Typography variant="body2" color="text.secondary">
                Provide additional mandatory production details or complete sections skipped during
                the registration.
              </Typography>
              <Stack direction="row" spacing={2} alignItems="center">
                <Button
                  variant="contained"
                  onClick={handleCreatePayroll}
                  disabled={isDisableRunPayroll}
                >
                  {isCreating ? 'Creating...' : 'Run new Payroll'}
                </Button>
                <RHFAutocomplete
                  name="payPeriod"
                  size="small"
                  options={payPeriods}
                  getOptionLabel={(option) => option.label}
                  disableClearable
                  isOptionEqualToValue={(option, value) => option.id === value.id}
                  sx={{ width: 400 }}
                />
                <Typography variant="body2" color="text.secondary">
                  Payday: {payday ? fDate(payday, 'ddd. MMM D, YYYY') : null}
                </Typography>
              </Stack>
              {validationMessage && (
                <Typography variant="body2" color="error" sx={{ mt: 1 }}>
                  {validationMessage}
                </Typography>
              )}
            </Stack>
          </Box>

          <Card elevation={0} sx={{ border: 1, borderColor: 'divider' }}>
            <Tabs
              value={tab}
              onChange={(_v, v) => setTab(v)}
              sx={[
                (theme) => ({
                  px: 2.5,
                  boxShadow: `inset 0 -2px 0 0 ${varAlpha(theme.vars.palette.grey['500Channel'], 0.08)}`,
                }),
              ]}
            >
              {TABS.map(({ label, value }) => (
                <Tab key={value} iconPosition="end" value={value} label={label} />
              ))}
            </Tabs>

            {tab === 'history' && <PayrollHistory />}
            {tab === 'settings' && <EmptyContent title="No pay settings" sx={{ py: 10 }} />}
            {tab === 'options' && <OtherPayrollOptions />}
          </Card>
        </Stack>

        <ConfirmDialog
          open={openConfirmation}
          onClose={() => setOpenConfirmation(false)}
          title="Confirm Payroll Creation"
          content={
            <>
              <Typography>Are you sure you want to create a new payroll run?</Typography>
              <Typography variant="body2" sx={{ mt: 1, fontWeight: 'bold' }}>
                Period: {methods.watch('payPeriod')?.label}
              </Typography>
            </>
          }
          action={
            <Button
              variant="contained"
              color="primary"
              onClick={handleSubmit(handleConfirmSubmit)}
              disabled={isCreating}
            >
              {isCreating ? 'Creating...' : 'Confirm'}
            </Button>
          }
        />
      </Container>
    </Form>
  );
};

export default PayrollView;
