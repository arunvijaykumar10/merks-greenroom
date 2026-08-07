import { useMemo } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';

import { getApiErrorMessage } from 'src/utils/getApiErrorMessage';

import { useCreateOffCyclePayrollMutation } from 'src/pages/admin/payroll/api';

import { toast } from 'src/components/snackbar';

import { payrollRunSchema } from '../../../payrollRunSchema';
import { useOffCyclePayrollData } from './useOffCyclePayrollData';

import type { PayrollRunFormData } from '../../../payrollRunSchema';

interface UseOffCyclePayrollFormReturn {
  methods: any;
  onSubmit: (selectedEmployees?: number[]) => Promise<number | undefined>;
  isCreating: boolean;
  selectedPayPeriod: PayrollRunFormData['payPeriod'];
}

export function useOffCyclePayrollForm(): UseOffCyclePayrollFormReturn {
  const [createOffCyclePayroll, { isLoading: isCreating }] = useCreateOffCyclePayrollMutation();
  const { payrollRun } = useOffCyclePayrollData();

  const methods = useForm<PayrollRunFormData>({
    resolver: zodResolver(payrollRunSchema(false)),
    mode: 'onChange',
    defaultValues: {
      payPeriod: null,
      reRunPayPeriod: null,
    },
  });

  const { watch, handleSubmit } = methods;

  const payday = useMemo(() => payrollRun?.payday, [payrollRun?.payday]);

  const formPayPeriod = watch('payPeriod');

  const submitHandler = async (
    data: PayrollRunFormData,
    selectedEmployees?: number[]
  ): Promise<number | undefined> => {
    const startDate = data?.payPeriod?.value.period_start;
    const endDate = data?.payPeriod?.value.period_end;

    if (!payrollRun?.company_id || !startDate || !endDate) {
      toast.error('Missing required payroll information');
      return undefined;
    }

    const payload = {
      company_id: payrollRun.company_id,
      payroll_run: {
        period_start: startDate,
        period_end: endDate,
        run_date: new Date().toISOString().split('T')[0],
        pay_date: payday,
        purpose: 'Year-end bonus',
        force_supplemental_withholding: true,
        ...(selectedEmployees && { employee_ids: selectedEmployees }),
      },
    };

    try {
      const result = await createOffCyclePayroll(payload).unwrap();
      return result.id;
    } catch (error) {
      const errorMessage = getApiErrorMessage(error);
      console.error('Failed to create off-cycle payroll:', errorMessage);
      toast.error(`Failed: ${errorMessage}`);
      throw error;
    }
  };

  const onSubmit = async (selectedEmployees?: number[]): Promise<number | undefined> => {
    let payrollId: number | undefined;

    await handleSubmit(async (data: PayrollRunFormData) => {
      payrollId = await submitHandler(data, selectedEmployees);
    })();

    return payrollId;
  };

  return {
    methods,
    onSubmit,
    isCreating,
    selectedPayPeriod: formPayPeriod,
  };
}
