import type { z } from 'zod';
import type {
  PayrollIncrements,
  PayrollIncrementsMutationParams,
} from 'src/pages/admin/payroll/types';

import _ from 'lodash';
import { useMemo } from 'react';
import { type UseFormReturn } from 'react-hook-form';

import { Stack } from '@mui/material';

import { store } from 'src/redux/store';

import { RHFAutocomplete } from 'src/components/hook-form';
import { UnitField, AmountField, CostCodeField } from 'src/components/form-fields';

import { BasePayrollForm } from '../BasePayrollForm';
import { PayrollFormAddedItemList } from '../PayrollFormAddedItemList';
import { createPayrollIncrementSchema, type PayrollIncrementFormSchema } from './schema';

interface PayrollIncrementFormProps {
  open: boolean;
  onClose: () => void;
  entityId: number;
  editingItem?: PayrollIncrements | null;
  onEdit?: (params: PayrollIncrementsMutationParams & { id: number }) => Promise<boolean>;
  onBulkCreate?: (params: PayrollIncrementsMutationParams[]) => Promise<boolean>;
  classCode: string;
  options?: string[];
  incrementData?: Array<{
    id: string;
    label: string;
    minAmount: string;
    frequency: string;
  }>;
}

export const PayrollIncrementForm = ({
  open,
  onClose,
  entityId,
  editingItem,
  onEdit,
  onBulkCreate,
  classCode,
  options = [],
  incrementData = [],
}: PayrollIncrementFormProps) => {
  const hasClassCodes = store.getState().app.company?.has_class_codes;
  const incrementSchema = useMemo(() => createPayrollIncrementSchema(), []);

  const defaultValues: PayrollIncrementFormSchema = useMemo(
    () => ({
      increment_type: editingItem?.name || '',
      rate: Number(editingItem?.rate) || 0,
      units: Number(editingItem?.units) || 1,
      cost_code: editingItem?.cost_code || '',
    }),
    [editingItem]
  );

  const formatItemData = (data: PayrollIncrementFormSchema) => ({
    increment_type: data.increment_type,
    rate: data.rate,
    units: data.units,
    cost_code: data.cost_code,
    class_code: classCode,
  });

  const calculateTotal = (
    items: PayrollIncrementFormSchema[],
    editingItemParam?: PayrollIncrements | null,
    watchedValues?: { rate?: number; units?: number }
  ) => {
    if (editingItemParam) {
      const rate = Number(watchedValues?.rate) || 0;
      const units = Number(watchedValues?.units) || 1;
      return rate * units;
    }
    return _.sumBy(items, (item) => item.rate * item.units);
  };

  const renderFormFields = (methods: UseFormReturn<PayrollIncrementFormSchema>) => (
    <>
      <RHFAutocomplete
        name="increment_type"
        label="Increment Type"
        placeholder="Select increment type"
        fullWidth
        options={options}
        disabled={!!editingItem}
        onChange={(event, value) => {
          methods.setValue('increment_type', value || '');
          if (value && !editingItem) {
            const selectedIncrement = _.find(incrementData, { label: value });
            if (selectedIncrement?.minAmount) {
              methods.setValue('rate', Number(selectedIncrement.minAmount));
            }
          }
        }}
      />
      <Stack direction="row" spacing={2}>
        <AmountField name="rate" label="Rate" fullWidth />
        <UnitField name="units" label="Units" fullWidth min={1} />
      </Stack>
      {hasClassCodes && (
        <CostCodeField name="cost_code" label="Cost Code" size="medium" fullWidth />
      )}
    </>
  );

  const renderItemsList = (
    items: PayrollIncrementFormSchema[],
    onDelete: (index: number) => void
  ) => (
    <PayrollFormAddedItemList
      items={items}
      onDelete={onDelete}
      getItemName={(item) => item.increment_type}
      getItemAmount={(item) => item.rate * item.units}
      getItemKey={(item, index) => `${item.increment_type}-${index}`}
    />
  );

  const clearFormData = () => ({
    increment_type: '',
    rate: 0,
    units: 1,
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
      title="Increment"
      description="Add performance bonuses, overtime, or other additional compensation"
      addButtonLabel="Add Increment"
      schema={incrementSchema as z.ZodType<PayrollIncrementFormSchema>}
      defaultValues={defaultValues}
      formatItemData={formatItemData}
      calculateTotal={calculateTotal}
      renderFormFields={renderFormFields}
      renderItemsList={renderItemsList}
      clearFormData={clearFormData}
    />
  );
};
