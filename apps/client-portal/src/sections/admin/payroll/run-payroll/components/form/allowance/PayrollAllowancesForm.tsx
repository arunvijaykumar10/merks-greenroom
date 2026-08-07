import type { z } from 'zod';
import type {
  PayrollAllowance,
  PayrollAllowanceMutationParams,
} from 'src/pages/admin/payroll/types';

import _ from 'lodash';
import { useMemo } from 'react';
import { type UseFormReturn } from 'react-hook-form';

import { store } from 'src/redux/store';

import { CostCodeField } from 'src/components/form-fields';
import { RHFTextField, RHFAutocomplete } from 'src/components/hook-form';

import { BasePayrollForm } from '../BasePayrollForm';
import { PayrollFormAddedItemList } from '../PayrollFormAddedItemList';
import { createPayrollAllowanceSchema, type PayrollAllowanceFormSchema } from './schema';

interface PayrollAllowancesFormProps {
  open: boolean;
  onClose: () => void;
  entityId: number;
  editingItem?: PayrollAllowance | null;
  onEdit?: (params: PayrollAllowanceMutationParams & { id: number }) => Promise<boolean>;
  onBulkCreate?: (params: PayrollAllowanceMutationParams[]) => Promise<boolean>;
  classCode: string;
  options?: string[];
}

export const PayrollAllowancesForm = ({
  open,
  onClose,
  entityId,
  editingItem,
  onEdit,
  onBulkCreate,
  classCode,
  options = [],
}: PayrollAllowancesFormProps) => {
  const hasClassCodes = store.getState().app.company?.has_class_codes;
  const allowanceSchema = useMemo(() => createPayrollAllowanceSchema(), []);

  const defaultValues: PayrollAllowanceFormSchema = useMemo(
    () => ({
      allowance_type: editingItem?.name || '',
      amount: Number(editingItem?.amount) || 0,
      cost_code: editingItem?.cost_code || '',
    }),
    [editingItem]
  );

  const formatItemData = (data: PayrollAllowanceFormSchema) => ({
    allowance_type: data.allowance_type,
    amount: data.amount,
    cost_code: data.cost_code,
    class_code: classCode,
  });

  const calculateTotal = (
    items: PayrollAllowanceFormSchema[],
    editingItemParam?: PayrollAllowance | null,
    watchedValues?: { amount?: number }
  ) => {
    if (editingItemParam) {
      return Number(watchedValues?.amount) || 0;
    }
    return _.sumBy(items, (item) => item.amount);
  };

  const renderFormFields = (methods: UseFormReturn<PayrollAllowanceFormSchema>) => (
    <>
      <RHFAutocomplete
        name="allowance_type"
        label="Allowance Type"
        placeholder="Select allowance type"
        fullWidth
        options={options}
        disabled={!!editingItem}
      />
      <RHFTextField name="amount" label="Amount" fullWidth />
      {hasClassCodes && (
        <CostCodeField name="cost_code" label="Cost Code" size="medium" fullWidth />
      )}
    </>
  );

  const renderItemsList = (
    items: PayrollAllowanceFormSchema[],
    onDelete: (index: number) => void
  ) => (
    <PayrollFormAddedItemList
      items={items}
      onDelete={onDelete}
      getItemName={(item) => item.allowance_type}
      getItemAmount={(item) => item.amount}
      getItemKey={(item, index) => `${item.allowance_type}-${index}`}
    />
  );

  const clearFormData = () => ({
    allowance_type: '',
    amount: 0,
    cost_code: '',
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
      title="Allowance"
      description="Add travel, meal, housing, or other expense allowances"
      addButtonLabel="Add Allowance"
      schema={allowanceSchema as z.ZodType<PayrollAllowanceFormSchema>}
      defaultValues={defaultValues}
      formatItemData={formatItemData}
      calculateTotal={calculateTotal}
      renderFormFields={renderFormFields}
      renderItemsList={renderItemsList}
      clearFormData={clearFormData}
    />
  );
};
