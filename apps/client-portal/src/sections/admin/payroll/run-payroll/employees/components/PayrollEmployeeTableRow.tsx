import type {
  PayrollPaymentRates,
  PayrollLineItemEmployee,
  SalaryAdjustmentQueryParams,
  PayrollAllowanceMutationParams,
  PayrollIncrementsMutationParams,
  PayrollDeductionsMutationParams,
  PayrollReimbursementMutationParams,
} from 'src/pages/admin/payroll/types';

import _ from 'lodash';
import { useMemo } from 'react';

import { TableCell, Typography } from '@mui/material';

import { fCurrency } from 'src/utils/format-number';

import {
  useDeleteEmployeeAllowanceMutation,
  useUpdateEmployeeAllowanceMutation,
  useDeleteEmployeeIncrementMutation,
  useUpdateEmployeeIncrementMutation,
  useUpdateEmployeeDeductionMutation,
  useDeleteEmployeeDeductionMutation,
  useBulkIncrementForEmployeeMutation,
  useBulkAllowancesForEmployeeMutation,
  useBulkDeductionsForEmployeeMutation,
  useDeleteEmployeeReimbursementMutation,
  useUpdateEmployeeReimbursementMutation,
  useBulkReimbursementsForEmployeeMutation,
  useDeleteEmployeeSalaryAdjustmentMutation,
} from 'src/pages/admin/payroll/api';

import { RHFTextField } from 'src/components/hook-form';

import { PayrollBaseTableRow } from '../../components';
import { PayrollEmployeeRowSkeleton } from '../../components/skeletons';
import {
  PayrollPayRateCell,
  ExpandableNameCell,
  PayrollIncrementCell,
  PayrollDeductionCell,
  PayrollAllowancesCell,
  PayrollReimbursementCell,
} from '../../components/table';

interface PayrollEmployeeTableRowProps {
  row: PayrollLineItemEmployee;
  isExpanded: boolean;
  isLoading: boolean;
  onToggleExpand: () => void;
  onUpdateHours: (employeeId: number, hours: string) => Promise<void>;
  onUpdateRate: (employeeId: number, rate: PayrollPaymentRates) => Promise<void>;
  classCode: string;
  companyId: number;
  payrollRunId: number;
  isSelected: boolean;
  onSelectRow: (id: number) => void;
}

export const PayrollEmployeeTableRow = ({
  row,
  isExpanded,
  isLoading,
  onToggleExpand,
  onUpdateHours,
  onUpdateRate,
  classCode,
  companyId,
  payrollRunId,
  isSelected,
  onSelectRow,
}: PayrollEmployeeTableRowProps) => {
  const [updateIncrement] = useUpdateEmployeeIncrementMutation();
  const [deleteIncrement] = useDeleteEmployeeIncrementMutation();
  const [updateAllowance] = useUpdateEmployeeAllowanceMutation();
  const [deleteAllowance] = useDeleteEmployeeAllowanceMutation();
  const [deleteSalaryAdjustment] = useDeleteEmployeeSalaryAdjustmentMutation();
  const [deleteEmployeeReimbursement] = useDeleteEmployeeReimbursementMutation();
  const [editEmployeeReimbursement] = useUpdateEmployeeReimbursementMutation();
  const [bulkIncrementOperations] = useBulkIncrementForEmployeeMutation();
  const [bulkAllowanceOperations] = useBulkAllowancesForEmployeeMutation();
  const [bulkReimbursementOperations] = useBulkReimbursementsForEmployeeMutation();
  const [bulkDeductionOperations] = useBulkDeductionsForEmployeeMutation();
  const [updateDeduction] = useUpdateEmployeeDeductionMutation();
  const [deleteDeduction] = useDeleteEmployeeDeductionMutation();

  const handleEditIncrement = async (
    formFields: PayrollIncrementsMutationParams & { id: number }
  ) => {
    try {
      await updateIncrement({
        companyId,
        payrollRunId,
        payrollLineItemId: row.employee_id,
        incrementId: formFields.id,
        payroll_increment: {
          increment_type: formFields.increment_type || '',
          rate: formFields.rate || 0,
          units: formFields.units || 1,
        },
      }).unwrap();
      return true;
    } catch (error) {
      console.error('Failed to update increment:', error);
      return false;
    }
  };

  const handleBulkCreateIncrements = async (formFields: PayrollIncrementsMutationParams[]) => {
    try {
      await bulkIncrementOperations({
        companyId,
        payrollRunId,
        employeeId: row.employee_id,
        operation: 'create',
        increments: _.map(formFields, (field) => ({
          increment_type: field.increment_type || '',
          rate: field.rate || 0,
          units: field.units || 1,
          ...(field.cost_code && { cost_code: field.cost_code }),
          ...(field.class_code && { class_code: field.class_code }),
        })),
      }).unwrap();
      return true;
    } catch (error) {
      console.error('Failed to create increments:', error);
      return false;
    }
  };

  const handleEditAllowance = async (
    formFields: PayrollAllowanceMutationParams & { id: number }
  ) => {
    try {
      await updateAllowance({
        companyId,
        payrollRunId,
        payrollLineItemId: row.employee_id,
        allowanceId: formFields.id,
        payroll_allowance: {
          allowance_type: formFields.allowance_type || '',
          amount: formFields.amount || 0,
          cost_code: formFields.cost_code,
          class_code: formFields.class_code,
        },
      }).unwrap();
      return true;
    } catch (error) {
      console.error('Failed to update allowance:', error);
      return false;
    }
  };

  const handleBulkCreateAllowances = async (formFields: PayrollAllowanceMutationParams[]) => {
    try {
      await bulkAllowanceOperations({
        companyId,
        payrollRunId,
        employeeId: row.employee_id,
        operation: 'create',
        allowances: _.map(formFields, (field) => ({
          allowance_type: field.allowance_type || '',
          amount: field.amount || 0,
          cost_code: field.cost_code,
          class_code: field.class_code,
        })),
      }).unwrap();
      return true;
    } catch (error) {
      console.error('Failed to create allowances:', error);
      return false;
    }
  };

  const handleEditDeduction = async (
    formFields: PayrollDeductionsMutationParams & { id: number }
  ) => {
    try {
      await updateDeduction({
        companyId,
        payrollRunId,
        payrollLineItemId: row.employee_id,
        deductionId: formFields.id,
        payroll_deduction: {
          deduction_type: formFields.deduction_type || '',
          deduction_category: formFields.deduction_category || 'pre_tax',
          rate: formFields.rate || 0,
          units: formFields.units || 1,
          cost_code: formFields.cost_code,
          class_code: formFields.class_code,
        },
      }).unwrap();
      return true;
    } catch (error) {
      console.error('Failed to update deduction:', error);
      return false;
    }
  };

  const handleBulkCreateDeductions = async (formFields: PayrollDeductionsMutationParams[]) => {
    try {
      await bulkDeductionOperations({
        companyId,
        payrollRunId,
        employeeId: row.employee_id,
        operation: 'create',
        deductions: _.map(formFields, (field) => ({
          deduction_type: field.deduction_type || '',
          deduction_category: field.deduction_category || 'pre_tax',
          rate: field.rate || 0,
          units: field.units || 1,
          cost_code: field.cost_code,
          class_code: field.class_code,
        })),
      }).unwrap();
      return true;
    } catch (error) {
      console.error('Failed to create deductions:', error);
      return false;
    }
  };

  const handleEditReimbursement = async (
    formFields: PayrollReimbursementMutationParams & { id: number }
  ) => {
    try {
      await editEmployeeReimbursement({
        companyId,
        payrollRunId,
        lineItemId: row.employee_id,
        reimbursementId: formFields.id,
        payrollReimbursement: {
          reimbursement_type: formFields.reimbursement_type || '',
          amount: String(formFields.amount || 0),
          ...(formFields.document && { document: formFields.document }),
          description: formFields.description || '',
          cost_code: formFields.cost_code || '',
          class_code: formFields.class_code,
        },
      }).unwrap();
      return true;
    } catch (error) {
      console.error('Failed to update reimbursement:', error);
      return false;
    }
  };

  const handleBulkCreateReimbursements = async (
    formFields: PayrollReimbursementMutationParams[]
  ) => {
    try {
      await bulkReimbursementOperations({
        companyId,
        payrollRunId,
        employeeId: row.employee_id,
        operation: 'create',
        reimbursements: _.map(formFields, (field) => ({
          reimbursement_type: field.reimbursement_type || '',
          cost_code: field.cost_code || '',
          amount: String(field.amount || 0),
          ...(field.document && { document: field.document }),
          description: field.description || '',
        })),
      }).unwrap();
      return true;
    } catch (error) {
      console.error('Failed to create reimbursements:', error);
      return false;
    }
  };

  const handleDeleteIncrement = async (params: { incrementId: number }) => {
    await deleteIncrement({
      companyId,
      payrollRunId,
      payrollLineItemId: row.employee_id,
      ...params,
    }).unwrap();
  };

  const handleDeleteAllowance = async (params: { allowanceId: number }) => {
    await deleteAllowance({
      companyId,
      payrollRunId,
      payrollLineItemId: row.employee_id,
      ...params,
    }).unwrap();
  };

  const handleDeleteDeduction = async (params: { deductionId: number }) => {
    await deleteDeduction({
      companyId,
      payrollRunId,
      payrollLineItemId: row.employee_id,
      ...params,
    }).unwrap();
  };

  const handleDeleteReimbursement = async (params: { reimbursementId: number }) => {
    await deleteEmployeeReimbursement({
      companyId,
      payrollRunId,
      lineItemId: row.employee_id,
      ...params,
    }).unwrap();
  };

  const selectedRate = useMemo(
    () =>
      _.find(
        row.available_pay_rates || [],
        (rate: PayrollPaymentRates) =>
          Math.abs(_.toNumber(rate.pay_rate) - _.toNumber(row.pay_rate)) < 1
      ),
    [row.available_pay_rates, row.pay_rate]
  );

  const unionSuffix = ` - ${row.union_type || 'Non Union'}`;
  const subtitle = `${_.startCase(row.payee_type)}${unionSuffix}`;

  return (
    <PayrollBaseTableRow
      id={row.line_item_id}
      isSelected={isSelected}
      isExpanded={isExpanded}
      isLoading={isLoading}
      onSelectRow={onSelectRow}
      onToggleExpand={onToggleExpand}
      loadingComponent={<PayrollEmployeeRowSkeleton />}
    >
      <ExpandableNameCell name={row.full_name} subtitle={subtitle} />

      <PayrollPayRateCell
        row={{
          id: row.employee_id,
          available_pay_rates: row.available_pay_rates,
          salary_adjustments: row.salary_adjustments,
        }}
        selectedRate={selectedRate || null}
        isExpanded={isExpanded}
        onRateChange={(newValue: PayrollPaymentRates | null) => {
          if (newValue) {
            onUpdateRate(row.employee_id, newValue);
          }
        }}
        deleteMutation={async (params: SalaryAdjustmentQueryParams) => {
          await deleteSalaryAdjustment(params).unwrap();
        }}
        classCode={classCode}
        companyId={companyId}
        payrollRunId={payrollRunId}
      />

      <TableCell align="center">
        <RHFTextField
          name={`employees.${row.employee_id}.hours`}
          type="number"
          sx={{ width: 200 }}
          onBlur={(event) => {
            const value = event.target.value;
            onUpdateHours(row.employee_id, value);
          }}
        />
        {isExpanded && (
          <Typography variant="caption" sx={{ display: 'block', mt: 0.5, color: 'text.secondary' }}>
            {row.working_hours.hours} hrs × {fCurrency(row.working_hours.hourly_rate)} ={' '}
            {fCurrency(row.working_hours.total_hourly_rate)}
          </Typography>
        )}
      </TableCell>

      <PayrollIncrementCell
        row={{
          id: row.employee_id,
          increments: row.increments,
          payee_id: row.payee_id,
          union_association_id: row.union_association_id,
        }}
        onEdit={handleEditIncrement}
        onDelete={handleDeleteIncrement}
        onBulkCreate={handleBulkCreateIncrements}
        classCode={classCode}
        isExpanded={isExpanded}
        totalHourlyRate={Number(row.working_hours.total_hourly_rate)}
        earningCode={selectedRate?.earning_code || undefined}
      />

      <TableCell align="center">
        <Typography>{fCurrency(row.total_gross_wages)}</Typography>
      </TableCell>

      <PayrollDeductionCell
        row={{
          id: row.employee_id,
          deductions: row.deductions,
        }}
        onEdit={handleEditDeduction}
        onDelete={handleDeleteDeduction}
        onBulkCreate={handleBulkCreateDeductions}
        classCode={classCode}
        grossWages={row.total_gross_wages}
        existingDeductionsTotal={row.deductions?.total}
        isExpanded={isExpanded}
      />

      <PayrollAllowancesCell
        row={{
          id: row.employee_id,
          allowances: row.allowances,
        }}
        onEdit={handleEditAllowance}
        onDelete={handleDeleteAllowance}
        onBulkCreate={handleBulkCreateAllowances}
        classCode={classCode}
        isExpanded={isExpanded}
      />

      <PayrollReimbursementCell
        row={{
          id: row.employee_id,
          reimbursements: row.reimbursements || { total: 0, breakdown: [] },
        }}
        onEdit={handleEditReimbursement}
        onDelete={handleDeleteReimbursement}
        onBulkCreate={handleBulkCreateReimbursements}
        classCode={classCode}
        isExpanded={isExpanded}
      />

      <TableCell align="center">
        <Typography>{fCurrency(row.total_reimbursements_allowances || 0)}</Typography>
      </TableCell>
    </PayrollBaseTableRow>
  );
};
