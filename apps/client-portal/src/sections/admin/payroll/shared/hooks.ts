import _ from 'lodash';
import { useMemo } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';

import { getApiErrorMessage } from 'src/utils/getApiErrorMessage';

import { useSelector } from 'src/redux/store';
import { selectCurrentCompanyId } from 'src/redux/slice/selectors';
import {
  useListPayrollRunsQuery,
  useCreatePayrollRunMutation,
  useGetNewPayrollRunDetailsQuery,
} from 'src/pages/admin/payroll/api';

import { toast } from 'src/components/snackbar';

import { payrollRunSchema } from '../payrollRunSchema';
import { formatLabel, createPayrollPayload } from './utils';

import type { PayrollRunFormData } from '../payrollRunSchema';

export function usePayrollData() {
  const currentCompanyId = useSelector(selectCurrentCompanyId);
  const { data: newPayrollRunDetailsResponse, isLoading: isLoadingPayroll } =
    useGetNewPayrollRunDetailsQuery({
      companyId: currentCompanyId,
    });

  const {
    data: payrollsResponse,
    isLoading: isLoadingPayrolls,
    isFetching: isFetchingPayrolls,
  } = useListPayrollRunsQuery(
    { companyId: currentCompanyId },
    {
      skip: !currentCompanyId,
    }
  );

  const payPeriods = useMemo(
    () =>
      newPayrollRunDetailsResponse?.data.payroll_run.unpaid_weeks?.map((w) => ({
        id: w.period_start,
        label: formatLabel(w.period_start, w.period_end),
        value: {
          period_start: w.period_start,
          period_end: w.period_end,
        },
      })) || [],
    [newPayrollRunDetailsResponse]
  );

  const paidPeriods = useMemo(
    () =>
      newPayrollRunDetailsResponse?.data.payroll_run.paid_weeks?.map((w) => ({
        id: w.period_start,
        label: formatLabel(w.period_start, w.period_end),
        value: {
          period_start: w.period_start,
          period_end: w.period_end,
        },
      })) || [],
    [newPayrollRunDetailsResponse]
  );

  const payday = useMemo(
    () => newPayrollRunDetailsResponse?.data?.payroll_run?.payday,
    [newPayrollRunDetailsResponse]
  );

  const payrollRun = useMemo(
    () => newPayrollRunDetailsResponse?.data?.payroll_run,
    [newPayrollRunDetailsResponse]
  );

  const draftPayrollId = useMemo(
    () => _.find(payrollsResponse, { status: 'draft' })?.id || 0,
    [payrollsResponse]
  );

  return {
    payPeriods,
    paidPeriods,
    payday,
    payrollRun,
    currentCompanyId,
    isLoadingPayroll,
    newPayrollRunDetailsResponse,
    draftPayrollId,
    isLoadingPayrolls: isLoadingPayrolls || isFetchingPayrolls,
  };
}

export function usePayrollForm(isRerun = false) {
  const [createPayrollRun, { isLoading: isCreating }] = useCreatePayrollRunMutation();
  const { payrollRun } = usePayrollData();

  const methods = useForm<PayrollRunFormData>({
    resolver: zodResolver(payrollRunSchema(isRerun)),
    mode: 'onChange',
    defaultValues: {
      payPeriod: null,
      reRunPayPeriod: null,
    },
  });

  const { watch, handleSubmit } = methods;

  const formPayPeriod = watch('payPeriod');

  const onSubmit = async (): Promise<number | undefined> => {
    let payrollId: number | undefined;

    await handleSubmit(async (data: PayrollRunFormData) => {
      const fieldName = isRerun ? 'reRunPayPeriod' : 'payPeriod';
      const startDate = data?.[fieldName]?.value.period_start;
      const endDate = data?.[fieldName]?.value.period_end;

      if (!payrollRun?.company_id || !startDate || !endDate) {
        toast.error('Missing required payroll information');
        return;
      }

      const payload = createPayrollPayload(payrollRun.company_id, startDate, endDate, isRerun);

      try {
        const result = await createPayrollRun(payload).unwrap();
        payrollId = result.data?.payroll_run?.id;
      } catch (error) {
        const errorMessage = getApiErrorMessage(error);
        console.error('Failed to create payroll run:', errorMessage);
        toast.error(`Failed: ${errorMessage}`);
        throw error;
      }
    })();

    return payrollId;
  };

  return {
    methods,
    onSubmit,
    isCreating,
    selectedpayPeriod: formPayPeriod,
  };
}
