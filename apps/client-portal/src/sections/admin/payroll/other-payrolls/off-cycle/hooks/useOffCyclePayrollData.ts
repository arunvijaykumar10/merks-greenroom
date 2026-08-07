import type {
  OffCyclePeriodOption,
  OffCyclePayrollDetailsResponse,
} from 'src/pages/admin/payroll/types';

import { useMemo } from 'react';

import { useSelector } from 'src/redux/store';
import { selectCurrentCompanyId } from 'src/redux/slice/selectors';
import { useGetOffCyclePayrollDetailsQuery } from 'src/pages/admin/payroll/api';

import { usePayrollData } from '../../../shared/hooks';

interface UseOffCyclePayrollDataReturn {
  availablePeriods: OffCyclePeriodOption[];
  payday: string | undefined;
  payrollRun: any;
  currentCompanyId: number | undefined;
  isLoadingOffCycle: boolean;
  offCyclePayrollDetailsResponse: OffCyclePayrollDetailsResponse | undefined;
}

export function useOffCyclePayrollData(): UseOffCyclePayrollDataReturn {
  const currentCompanyId = useSelector(selectCurrentCompanyId);
  const { data: offCyclePayrollDetailsResponse, isLoading: isLoadingOffCycle } =
    useGetOffCyclePayrollDetailsQuery({
      companyId: currentCompanyId,
    });

  const { payrollRun } = usePayrollData();

  const availablePeriods: OffCyclePeriodOption[] = useMemo(
    () =>
      offCyclePayrollDetailsResponse?.data.available_periods?.map((period) => ({
        id: period.id.toString(),
        label: period.display_text,
        value: {
          period_start: period.period_start,
          period_end: period.period_end,
        },
      })) || [],
    [offCyclePayrollDetailsResponse]
  );

  const payday = useMemo(() => payrollRun?.payday, [payrollRun?.payday]);

  return {
    availablePeriods,
    payday,
    payrollRun,
    currentCompanyId,
    isLoadingOffCycle,
    offCyclePayrollDetailsResponse,
  };
}
