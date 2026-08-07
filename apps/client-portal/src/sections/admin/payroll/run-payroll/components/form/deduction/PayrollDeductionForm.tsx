import type { z } from 'zod';
import type {
  PayrollDeductions,
  PayrollDeductionsMutationParams,
} from 'src/pages/admin/payroll/types';

import _ from 'lodash';
import { useMemo } from 'react';
import { type UseFormReturn } from 'react-hook-form';

import { Stack } from '@mui/material';

import { RHFTextField } from 'src/components/hook-form';
import { UnitField, AmountField } from 'src/components/form-fields';

import { BasePayrollForm } from '../BasePayrollForm';
import { PayrollFormAddedItemList } from '../PayrollFormAddedItemList';
import { payrollDeductionSchema, type PayrollDeductionFormSchema } from './schema';

interface PayrollDeductionFormProps {
  open: boolean;
  onClose: () => void;
  entityId: number;
  editingItem?: PayrollDeductions | null;
  onEdit?: (params: PayrollDeductionsMutationParams & { id: number }) => Promise<boolean>;
  onBulkCreate?: (params: PayrollDeductionsMutationParams[]) => Promise<boolean>;
  classCode: string;
  grossWages?: number;
  existingDeductionsTotal?: number;
}

export const PayrollDeductionForm = ({
  open,
  onClose,
  entityId,
  editingItem,
  onEdit,
  onBulkCreate,
  classCode,
  grossWages = 0,
  existingDeductionsTotal = 0,
}: PayrollDeductionFormProps) => {
  const defaultValues = useMemo(
    () => ({
      deduction_type: editingItem?.type || '',
      deduction_category: (editingItem?.category as 'pre_tax' | 'post_tax') || 'pre_tax',
      rate: Number(editingItem?.rate) || 0,
      units: Number(editingItem?.units) || 1,
    }),
    [editingItem]
  );

  const formatItemData = (data: PayrollDeductionFormSchema) => ({
    deduction_type: data.deduction_type,
    deduction_category: data.deduction_category,
    rate: data.rate,
    units: data.units,
    class_code: classCode,
  });

  const calculateTotal = (
    items: PayrollDeductionFormSchema[],
    editingItemParam?: PayrollDeductions | null,
    watchedValues?: { rate?: number; units?: number }
  ) => {
    if (editingItemParam) {
      const rate = Number(watchedValues?.rate) || 0;
      const units = Number(watchedValues?.units) || 1;
      return rate * units;
    }
    return _.sumBy(items, (item) => item.rate * item.units);
  };

  const renderFormFields = (methods: UseFormReturn<PayrollDeductionFormSchema>) => (
    <>
      <RHFTextField
        name="deduction_type"
        label="Deduction Type"
        placeholder="Enter deduction type"
        fullWidth
        disabled={!!editingItem}
      />
      <Stack direction="row" spacing={2}>
        <AmountField name="rate" label="Rate" fullWidth />
        <UnitField name="units" label="Units" fullWidth min={1} />
      </Stack>
    </>
  );

  const renderItemsList = (
    items: PayrollDeductionFormSchema[],
    onDelete: (index: number) => void
  ) => (
    <PayrollFormAddedItemList
      items={items}
      onDelete={onDelete}
      getItemName={(item) => item.deduction_type}
      getItemAmount={(item) => item.rate * item.units}
      getItemKey={(item, index) => `${item.deduction_type}-${index}`}
      amountColor="error.main"
      amountPrefix="-"
    />
  );

  const clearFormData = () => ({
    deduction_type: '',
    deduction_category: 'pre_tax' as const,
    rate: 0,
    units: 1,
  });

  return (
    <BasePayrollForm
      open={open}
      onClose={onClose}
      entityId={entityId}
      editingItem={editingItem}
      onEdit={onEdit}
      onBulkCreate={onBulkCreate}
      classCode={classCode}
      title="Deduction"
      description="Add tax withholdings, union dues, or other deductions from gross wages"
      addButtonLabel="Add Deduction"
      schema={payrollDeductionSchema as z.ZodType<PayrollDeductionFormSchema>}
      defaultValues={defaultValues}
      formatItemData={formatItemData}
      calculateTotal={calculateTotal}
      renderFormFields={renderFormFields}
      renderItemsList={renderItemsList}
      clearFormData={clearFormData}
      totalColor="error.main"
      totalPrefix="-"
    />
  );
};
