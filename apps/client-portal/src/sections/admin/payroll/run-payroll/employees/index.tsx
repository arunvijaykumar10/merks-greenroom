import type { PayrollPaymentRates, PayrollLineItemEmployee } from 'src/pages/admin/payroll/types';

import _ from 'lodash';
import dayjs from 'dayjs';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm, type FieldPath } from 'react-hook-form';
import { useMemo, useState, useEffect, forwardRef, useCallback, useImperativeHandle } from 'react';

import { useSearchParams } from 'src/routes/hooks';

import { getApiErrorMessage } from 'src/utils/getApiErrorMessage';

import { useSelector } from 'src/redux/store';
import { useTableState, useStepperSectionAction } from 'src/hooks';
import { selectCurrentCompanyId } from 'src/redux/slice/selectors';
import {
  useListThirdPartiesQuery,
  useGetPayrollEmployeesQuery,
  useCreateThirdPartiesMutation,
  useUpdatePayrollEmployeeMutation,
  usePopulateUpdatedItemsToPayrollMutation,
} from 'src/pages/admin/payroll/api';

import { Form } from 'src/components/hook-form';
import { toast } from 'src/components/snackbar';

import { PayrollEmployeeTable } from './components';
import { PayrollEmployeesSkeleton } from '../components/skeletons';
import { createPayrollEmployeesSchema } from './payrollEmployeesSchema';
import { PayrollAddPayeesDialog } from '../components/PayrollAddPayeesDialog';

interface PayrollEmployeesSectionProps {
  searchValue?: string;
  onSearchChange?: (value: string) => void;
}

interface PayrollEmployeesSectionRef {
  openAddDialog: () => void;
  sectionAction: () => Promise<{ success: boolean }>;
}

export const PayrollEmployeesSection = forwardRef<
  PayrollEmployeesSectionRef,
  PayrollEmployeesSectionProps
>(({ searchValue: externalSearchValue, onSearchChange: externalOnSearchChange }, ref) => {
  const [searchValue, setSearchValue] = useState('');
  const [allEmployees, setAllEmployees] = useState<PayrollLineItemEmployee[]>([]);
  const [expanded, setExpanded] = useState<Record<number, boolean>>({});
  const [loadingRows, setLoadingRows] = useState<Set<number>>(new Set());
  const [openPayeeDialog, setOpenPayeeDialog] = useState<boolean>(false);

  const finalSearchValue = externalSearchValue ?? searchValue;

  const {
    page,
    rowsPerPage,
    batchPage,
    sortConfig,
    handlePageChange,
    handleRowsPerPageChange,
    handleSort,
  } = useTableState({
    resetOnDependencies: [finalSearchValue],
  });

  const currentCompanyId = useSelector(selectCurrentCompanyId);
  const searchParams = useSearchParams();
  const payrollRunId = _.toNumber(searchParams.get('id')) || 0;

  const queryParams = useMemo(
    () => ({
      companyId: currentCompanyId ?? 0,
      payrollRunId: Number(payrollRunId),
      page: batchPage,
      limit: rowsPerPage,
      search: finalSearchValue || undefined,
      sort_by: sortConfig.key,
      sort_direction: sortConfig.direction,
    }),
    [
      currentCompanyId,
      payrollRunId,
      batchPage,
      rowsPerPage,
      finalSearchValue,
      sortConfig.key,
      sortConfig.direction,
    ]
  );

  const { data: payrollVendorsResponse } = useListThirdPartiesQuery(
    { companyId: currentCompanyId ?? 0, payrollRunId },
    { skip: !currentCompanyId || !payrollRunId }
  );

  const [updatePayrollLineItem] = useUpdatePayrollEmployeeMutation();
  const [populateEmployees, { isLoading: isPopulating }] =
    usePopulateUpdatedItemsToPayrollMutation();

  const [createVendors] = useCreateThirdPartiesMutation();

  const isThirdPartiesEmpty = useMemo(() => {
    const vendorsData = payrollVendorsResponse?.data;
    if (!vendorsData) return true;

    return _.every(['contractors', 'vendors', 'agents', 'managers', 'child_trusts'], (key) =>
      _.isEmpty(vendorsData[key as keyof typeof vendorsData])
    );
  }, [payrollVendorsResponse]);

  const { data: payrollEmployeesResponse, isLoading } = useGetPayrollEmployeesQuery(queryParams, {
    skip: !payrollRunId || !currentCompanyId,
  });

  const totalEmployeesCount = useMemo(
    () => payrollEmployeesResponse?.data?.pagination?.total || 0,
    [payrollEmployeesResponse?.data?.pagination?.total]
  );

  const classCode = useMemo(() => {
    const endDateRaw = payrollEmployeesResponse?.data?.payroll_run?.period_end;
    return endDateRaw ? `w/e ${dayjs(endDateRaw).format('MM/DD/YY')}` : '';
  }, [payrollEmployeesResponse]);

  useEffect(() => {
    if (payrollEmployeesResponse?.data?.line_items) {
      setAllEmployees(payrollEmployeesResponse.data.line_items);
    }
  }, [payrollEmployeesResponse]);

  const handleSearchChange = useCallback(
    (value: string) => {
      if (externalOnSearchChange) {
        externalOnSearchChange(value);
      } else {
        setSearchValue(value);
      }
    },
    [externalOnSearchChange]
  );

  const defaultValues = useMemo(
    () => ({
      employees: _.reduce(
        allEmployees,
        (acc, row) => {
          const selectedRate = _.find(
            row.available_pay_rates || [],
            (rate: PayrollPaymentRates) =>
              Math.abs(_.toNumber(rate.pay_rate) - _.toNumber(row.pay_rate)) < 1
          );
          acc[row.employee_id] = {
            pay_rate: selectedRate || null,
            hours: row.working_hours?.hours || '0',
          };
          return acc;
        },
        {} as Record<number, { pay_rate: PayrollPaymentRates | null; hours: string }>
      ),
    }),
    [allEmployees]
  );

  type PayrollEmployeeFormData = typeof defaultValues;

  const empSalaryAndHoursRate = useMemo(
    () =>
      _.reduce(
        allEmployees,
        (acc, row) => {
          acc[row.employee_id] = {
            pay_rate: _.toNumber(row.pay_rate) || 0,
            salary_adjustments_total: _.toNumber(row.salary_adjustments?.total) || 0,
            hourly_rate: _.toNumber(row.working_hours.hourly_rate) || 0,
          };
          return acc;
        },
        {} as Record<
          number,
          { pay_rate: number; salary_adjustments_total: number; hourly_rate: number }
        >
      ),
    [allEmployees]
  );

  const schema = useMemo(
    () => createPayrollEmployeesSchema({ empSalaryAndHoursRate }),
    [empSalaryAndHoursRate]
  );

  const methods = useForm<PayrollEmployeeFormData>({
    defaultValues,
    resolver: zodResolver(schema),
    mode: 'onChange',
    reValidateMode: 'onChange',
  });
  const {
    reset,
    formState: { isDirty },
  } = methods;

  useEffect(() => {
    if (!isDirty) {
      reset(defaultValues);
    }
  }, [defaultValues, reset, isDirty]);

  const handleToggleExpand = (id: number) => {
    setExpanded((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const handleUpdateHours = async (employeeId: number, hours: string) => {
    if (!currentCompanyId || !payrollRunId) {
      console.error('Missing required parameters for updating hours');
      return;
    }

    const fieldPath = `employees.${employeeId}.hours` as FieldPath<PayrollEmployeeFormData>;
    const isFieldValid = await methods.trigger(fieldPath);

    if (!isFieldValid) {
      return;
    }

    try {
      await updatePayrollLineItem({
        companyId: currentCompanyId,
        payrollRunId,
        employeeId,
        payrollEmployeeDetails: {
          hours: _.toString(_.toNumber(hours)),
        },
      }).unwrap();
      methods.clearErrors(fieldPath);
    } catch (error) {
      console.error('Failed to update hours:', error);
      const apiError = error as { data?: { errors?: { hours?: string[] } } };
      if (apiError?.data?.errors?.hours) {
        methods.setError(fieldPath, {
          type: 'manual',
          message: apiError.data.errors.hours[0],
        });
      }
    }
  };

  const handleUpdateRate = async (employeeId: number, rate: PayrollPaymentRates) => {
    if (!currentCompanyId || !payrollRunId) {
      console.error('Missing required parameters for updating rate');
      return;
    }

    setLoadingRows((prev) => new Set(prev).add(employeeId));
    try {
      await updatePayrollLineItem({
        companyId: currentCompanyId,
        payrollRunId,
        employeeId,
        payrollEmployeeDetails: {
          selected_pay_rate_id: rate.id,
        },
      }).unwrap();
    } catch (error) {
      console.error('Failed to update rate:', error);
    } finally {
      setLoadingRows((prev) => {
        const newSet = new Set(prev);
        newSet.delete(employeeId);
        return newSet;
      });
    }
  };

  const handleSectionAction = async (): Promise<{ success: boolean }> => {
    const isValid = await methods.trigger();
    if (!currentCompanyId || !payrollRunId || !isValid) return { success: false };

    try {
      await populateEmployees({
        companyId: currentCompanyId,
        payrollRunId,
        populateType: 'payroll_employee',
      }).unwrap();

      if (isThirdPartiesEmpty) {
        await createVendors({
          companyId: currentCompanyId,
          payrollRunId: Number(payrollRunId),
        }).unwrap();
      }
      return { success: true };
    } catch (error) {
      const errorMessage = getApiErrorMessage(error, 'Please enter valid hours for all employees');
      toast.error(errorMessage);
      return { success: false };
    }
  };

  useStepperSectionAction('payroll', 'employees', handleSectionAction);

  useImperativeHandle(ref, () => ({
    openAddDialog: () => setOpenPayeeDialog(true),
    sectionAction: handleSectionAction,
  }));

  if ((isLoading && !payrollEmployeesResponse) || isPopulating) {
    return <PayrollEmployeesSkeleton />;
  }

  return (
    <Form methods={methods}>
      {!!currentCompanyId && !!payrollRunId && (
        <PayrollEmployeeTable
          rows={allEmployees}
          companyId={currentCompanyId}
          payrollRunId={payrollRunId}
          expanded={expanded}
          loadingRows={loadingRows}
          onToggleExpand={handleToggleExpand}
          onUpdateHours={handleUpdateHours}
          onUpdateRate={handleUpdateRate}
          classCode={classCode}
          searchValue={finalSearchValue}
          onSearchChange={handleSearchChange}
          pagination={payrollEmployeesResponse?.data?.pagination}
          onPageChange={handlePageChange}
          onRowsPerPageChange={handleRowsPerPageChange}
          onSort={handleSort}
          page={page}
          rowsPerPage={rowsPerPage}
          totalCount={totalEmployeesCount}
          sortBy={sortConfig.key}
          sortDirection={sortConfig.direction}
          loading={isLoading}
        />
      )}

      <PayrollAddPayeesDialog
        open={openPayeeDialog}
        onClose={() => setOpenPayeeDialog(false)}
        payrollRunId={payrollRunId}
        payeeType="employees"
      />
    </Form>
  );
});
