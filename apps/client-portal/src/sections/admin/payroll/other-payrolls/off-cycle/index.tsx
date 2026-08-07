import { useState, useEffect, forwardRef, useImperativeHandle } from 'react';

import { useSelector } from 'src/redux/store';
import { selectCurrentCompanyId } from 'src/redux/slice/selectors';
import { useGetOffCycleAvailableEmployeesQuery } from 'src/pages/admin/payroll/api';

import { Form } from 'src/components/hook-form';
import { SplashScreen } from 'src/components/loading-screen';

import { useOffCyclePayrollData, useOffCyclePayrollForm } from './hooks';
import {
  OffCycleEmployeeTable,
  OffCyclePeriodSelector,
  OffCycleNoPeriodSelected,
  OffCycleEmployeeTableSkeleton,
  OffCyclePeriodSelectorSkeleton,
} from './components';

interface PayrollOffCycleRef {
  submit: () => Promise<number | undefined>;
}

interface PayrollOffCycleProps {
  changeDisableState: (isDisabled: boolean) => void;
}

export const PayrollOffCycle = forwardRef<PayrollOffCycleRef, PayrollOffCycleProps>(
  ({ changeDisableState }, ref) => {
    const { availablePeriods, payday, isLoadingOffCycle } = useOffCyclePayrollData();
    const { methods, onSubmit, isCreating } = useOffCyclePayrollForm();
    const [selectedEmployees, setSelectedEmployees] = useState<number[]>([]);

    const currentCompanyId = useSelector(selectCurrentCompanyId);
    const { setValue, watch } = methods;
    const selectedPeriod = watch('payPeriod');

    const { data: employeesData, isLoading: isLoadingEmployees } =
      useGetOffCycleAvailableEmployeesQuery(
        {
          companyId: currentCompanyId,
          period_start: selectedPeriod?.value?.period_start,
          period_end: selectedPeriod?.value?.period_end,
        },
        {
          skip:
            !currentCompanyId ||
            !selectedPeriod?.value?.period_start ||
            !selectedPeriod?.value?.period_end,
        }
      );

    const availableEmployees = employeesData?.data?.available_employees || [];

    useEffect(() => {
      changeDisableState(selectedEmployees.length === 0);
    }, [selectedEmployees, changeDisableState]);

    useEffect(() => {
      if (availablePeriods.length > 0 && !watch('payPeriod')) {
        setValue('payPeriod', availablePeriods[0]);
      }
    }, [availablePeriods, setValue, watch]);

    const handleSelectEmployee = (employeeId: number) => {
      setSelectedEmployees((prev) =>
        prev.includes(employeeId) ? prev.filter((id) => id !== employeeId) : [...prev, employeeId]
      );
    };

    const handleSelectAllEmployees = (checked: boolean) => {
      setSelectedEmployees(checked ? availableEmployees.map((emp) => emp.id) : []);
    };

    useImperativeHandle(ref, () => ({
      submit: async () => {
        if (selectedEmployees.length === 0) return undefined;
        return await onSubmit(selectedEmployees);
      },
    }));

    const renderTable = () => {
      if (isLoadingEmployees) return <OffCycleEmployeeTableSkeleton />;
      return (
        <OffCycleEmployeeTable
          employees={availableEmployees}
          selectedEmployees={selectedEmployees}
          isLoading={isLoadingEmployees}
          onSelectEmployee={handleSelectEmployee}
          onSelectAllEmployees={handleSelectAllEmployees}
        />
      );
    };

    if (isCreating) return <SplashScreen />;

    if (isLoadingOffCycle)
      return (
        <>
          <OffCyclePeriodSelectorSkeleton />
          <OffCycleEmployeeTableSkeleton />
        </>
      );

    return (
      <Form methods={methods}>
        {isLoadingOffCycle ? (
          <OffCyclePeriodSelectorSkeleton />
        ) : (
          <OffCyclePeriodSelector availablePeriods={availablePeriods} payday={payday} />
        )}

        {selectedPeriod ? renderTable() : <OffCycleNoPeriodSelected />}
      </Form>
    );
  }
);
