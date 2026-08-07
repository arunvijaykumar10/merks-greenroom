import type { RootState } from 'src/redux/store';
import type { PayeeAdjustment } from 'src/pages/admin/payees/types';

import _ from 'lodash';
import { z } from 'zod';
import { useSelector } from 'react-redux';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useMemo, forwardRef, useCallback, useImperativeHandle } from 'react';

import { Button } from '@mui/material';

import { fCurrency } from 'src/utils/format-number';

import {
  useCreatePayeeAdjustmentsMutation,
  useUpdatePayeeAdjustmentsMutation,
  useDeletePayeeAdjustmentsMutation,
} from 'src/pages/admin/payees/api';

import { ConfirmDialog } from 'src/components/custom-dialog';
import {
  AmountField,
  CostCodeField,
  FrequencyField,
  frequencyOptions,
  RHFTypeaheadField,
} from 'src/components/form-fields';

import { createAllowanceSchema } from 'src/sections/admin/payees/utils/schemas/allowancesSchema';
import { getAllowanceDefaultValues } from 'src/sections/admin/payees/utils/defaultValues/getAllowancesDefaultValues';

import { usePayeeData } from '../../hooks';
import { CrudTable, CrudTableRow, EditableTableSectionLayout } from '../shared';
import {
  TextCell,
  CrudTableCell,
  SecondaryTextCell,
  useCrudTableSection,
  TableSectionSkeleton,
} from './shared';

export const ALLOWANCES_CATEGORY_OPTIONS = [
  { id: 'kit_box_rental', label: 'Kit/Box Rental', value: 'Kit/Box Rental' },
  { id: 'per_diem', label: 'Per Diem', value: 'Per Diem' },
  { id: 'car_allowance', label: 'Car Allowance', value: 'Car Allowance' },
  { id: 'housing_allowance', label: 'Housing Allowance', value: 'Housing Allowance' },
  { id: 'meal_allowance', label: 'Meal Allowance', value: 'Meal Allowance' },
  { id: 'wellness_allowance', label: 'Wellness Allowance', value: 'Wellness Allowance' },
  { id: 'other', label: 'Other', value: 'Other' },
];

export const AllowanceForm = createAllowanceSchema();
export const AllowancesForm = z.object({
  allowances: z.array(createAllowanceSchema()).optional().default([]),
});
export type AllowanceFormData = z.infer<typeof AllowanceForm>;
export type AllowancesFormData = z.infer<typeof AllowancesForm>;

interface PayeeAllowancesSectionProps {
  payeeId?: number;
  isRepresentativeDialog: boolean;
  principalsPayeeId?: number;
  isNavigating?: boolean;
}

export const PayeeAllowancesSection = forwardRef<
  {
    validate: () => Promise<boolean>;
    submit: (payeeId?: number) => Promise<void>;
    isEditing: () => boolean;
  },
  PayeeAllowancesSectionProps
>(
  (
    {
      payeeId,
      isRepresentativeDialog: _isRepresentativeDialog,
      principalsPayeeId: _principalsPayeeId,
      isNavigating = false,
    },
    ref
  ) => {
    const hasClassCodes = useSelector((state: RootState) => state.app.company?.has_class_codes);
    const { payeeData, isLoading, currentCompanyId } = usePayeeData(payeeId);

    const [createAdjustment] = useCreatePayeeAdjustmentsMutation();
    const [updateAdjustment] = useUpdatePayeeAdjustmentsMutation();
    const [deleteAdjustment] = useDeletePayeeAdjustmentsMutation();

    const editMethods = useForm<AllowanceFormData>({
      resolver: zodResolver(AllowanceForm),
      defaultValues: getAllowanceDefaultValues(),
      mode: 'onChange',
    });

    const addMethods = useForm<AllowancesFormData>({
      resolver: zodResolver(AllowancesForm),
      defaultValues: { allowances: [] },
      mode: 'onChange',
    });

    const { getValues } = addMethods;

    const allowances = useMemo(
      () =>
        _.sortBy(
          _.filter(
            payeeData?.data?.engagement?.payee_adjustments || [],
            (adj): adj is PayeeAdjustment => adj.adjustment_type === 'allowance'
          ),
          'id'
        ),
      [payeeData?.data?.engagement?.payee_adjustments]
    );

    const formAllowances = getValues('allowances');

    const availableCategoryOptions = useMemo(() => {
      const usedCategories = new Set([
        ..._.map(allowances, 'category'),
        ..._.map(formAllowances, (item) => item.category),
      ]);
      return _.filter(ALLOWANCES_CATEGORY_OPTIONS, (opt) => !usedCategories.has(opt.value));
    }, [allowances, formAllowances]);

    const canAddMore = useMemo(
      () => _.size(availableCategoryOptions) > 0,
      [availableCategoryOptions]
    );

    const getEditCategoryOptions = useCallback(
      (currentCategory: string | undefined) => {
        const usedCategories = new Set(
          _.map(
            _.filter(allowances, (a) => a.category !== currentCategory),
            'category'
          )
        );
        return _.filter(ALLOWANCES_CATEGORY_OPTIONS, (opt) => !usedCategories.has(opt.value));
      },
      [allowances]
    );

    const {
      newRows,
      isAddSubmitting,
      editingId,
      confirmDeleteOpen,
      isSubmitting,
      handleEdit,
      handleSave,
      handleAddRow,
      handleSaveAll,
      handleCancel,
      handleDeleteNewRow,
      onCancelEdit,
      onDeleteClick,
      onDeleteConfirm,
      onDeleteCancel,
      getImperativeHandle,
    } = useCrudTableSection({
      payeeId,
      items: allowances,
      getDefaultValues: getAllowanceDefaultValues,
      editMethods,
      addMethods,
      arrayFieldName: 'allowances',
      onSave: async (data: AllowanceFormData, editingIdParam: number) => {
        await updateAdjustment({
          company_id: currentCompanyId,
          payee_id: payeeId!,
          adjustment_id: editingIdParam,
          adjustment: _.omitBy(
            {
              adjustment_type: 'allowance',
              category: data.category || '',
              amount: _.toNumber(data.amount),
              frequency: data.frequency || '',
              cost_code: data.cost_code || '',
            },
            _.isUndefined
          ),
        }).unwrap();
      },
      onDelete: async (id: number) => {
        await deleteAdjustment({
          company_id: currentCompanyId,
          payee_id: payeeId!,
          adjustmentId: id,
        }).unwrap();
      },
      onCreate: async (data: AllowancesFormData) => {
        const { allowances: allowancesData = [] } = data;
        if (_.size(allowancesData) > 0) {
          await createAdjustment({
            company_id: currentCompanyId,
            payee_id: payeeId!,
            adjustments: _.map(allowancesData, (allowance) =>
              _.omitBy(
                {
                  adjustment_type: 'allowance',
                  category: allowance.category || '',
                  amount: _.toNumber(allowance.amount),
                  frequency: allowance.frequency || '',
                  cost_code: allowance.cost_code || '',
                },
                _.isUndefined
              )
            ),
          }).unwrap();
        }
      },
      canAddMore,
      maxAddError: 'All allowance categories have been added',
    });

    useImperativeHandle(ref, getImperativeHandle);

    if (isLoading || isNavigating) {
      return (
        <TableSectionSkeleton
          columns={['Category', 'Amount', 'Frequency']}
          hasClassCodes={hasClassCodes}
        />
      );
    }

    return (
      <>
        <EditableTableSectionLayout
          title="Allowances"
          isLoading={isLoading}
          hasData={_.size(allowances) > 0 || _.size(newRows) > 0}
          emptyTitle="No allowances configured"
          isSubmitting={isSubmitting || isAddSubmitting}
          onSave={handleSaveAll}
          onCancel={handleCancel}
          onAddRow={handleAddRow}
          addButtonText="Add Allowance"
          addButtonDisabled={!canAddMore}
          showSaveButtons={_.size(newRows) > 0}
        >
          {_.size(allowances) || _.size(newRows) ? (
            <CrudTable
              columns={[
                { label: 'Category', minWidth: 160 },
                { label: 'Amount', minWidth: 120 },
                { label: 'Frequency', minWidth: 140 },
                ..._.compact([hasClassCodes && { label: 'Cost Code', minWidth: 120 }]),
                { label: 'Actions', align: 'right', width: 100 },
              ]}
            >
              {_.map(allowances, (allowance) => {
                const isEditing = editingId === allowance.id;

                return (
                  <CrudTableRow
                    key={allowance.id}
                    isEditing={isEditing}
                    isSubmitting={isSubmitting}
                    onSave={handleSave}
                    onCancelEdit={onCancelEdit}
                    onEdit={() => handleEdit(allowance)}
                    onDelete={
                      allowance.id ? () => allowance.id && onDeleteClick(allowance.id) : undefined
                    }
                  >
                    <CrudTableCell
                      isEditing={isEditing}
                      methods={editMethods}
                      editForm={
                        <RHFTypeaheadField
                          name="category"
                          size="small"
                          showOptionsOnClick
                          options={getEditCategoryOptions(allowance.category)}
                        />
                      }
                      displayValue={
                        <TextCell
                          value={
                            _.find(
                              ALLOWANCES_CATEGORY_OPTIONS,
                              (opt) => opt.value === allowance.category
                            )?.label || allowance.category
                          }
                          fontWeight={500}
                        />
                      }
                    />
                    <CrudTableCell
                      isEditing={isEditing}
                      methods={editMethods}
                      editForm={<AmountField name="amount" size="small" />}
                      displayValue={
                        <TextCell
                          value={allowance.amount ? fCurrency(allowance.amount) : undefined}
                          fontWeight={500}
                        />
                      }
                    />
                    <CrudTableCell
                      isEditing={isEditing}
                      methods={editMethods}
                      editForm={<FrequencyField name="frequency" size="small" />}
                      displayValue={
                        <SecondaryTextCell
                          value={
                            _.find(frequencyOptions, (opt) => opt.value === allowance.frequency)
                              ?.label || allowance.frequency
                          }
                        />
                      }
                    />
                    {hasClassCodes && (
                      <CrudTableCell
                        isEditing={isEditing}
                        methods={editMethods}
                        editForm={<CostCodeField name="cost_code" size="small" />}
                        displayValue={
                          <TextCell value={allowance.cost_code} color="text.secondary" />
                        }
                      />
                    )}
                  </CrudTableRow>
                );
              })}
              {_.map(newRows, (row, index) => (
                <CrudTableRow
                  key={row.id}
                  isNewRow
                  onCancelNewRow={() => handleDeleteNewRow(index)}
                >
                  <CrudTableCell
                    isEditing={false}
                    methods={addMethods}
                    editForm={
                      <RHFTypeaheadField
                        name={`allowances.${index}.category`}
                        size="small"
                        showOptionsOnClick
                        options={availableCategoryOptions}
                      />
                    }
                  />
                  <CrudTableCell
                    isEditing={false}
                    methods={addMethods}
                    editForm={<AmountField name={`allowances.${index}.amount`} size="small" />}
                  />
                  <CrudTableCell
                    isEditing={false}
                    methods={addMethods}
                    editForm={
                      <FrequencyField name={`allowances.${index}.frequency`} size="small" />
                    }
                  />
                  {hasClassCodes && (
                    <CrudTableCell
                      isEditing={false}
                      methods={addMethods}
                      editForm={
                        <CostCodeField name={`allowances.${index}.cost_code`} size="small" />
                      }
                    />
                  )}
                </CrudTableRow>
              ))}
            </CrudTable>
          ) : null}
        </EditableTableSectionLayout>

        <ConfirmDialog
          open={confirmDeleteOpen}
          onClose={onDeleteCancel}
          title="Delete Allowance"
          content="Are you sure you want to delete this allowance? This action cannot be undone."
          action={
            <Button
              variant="contained"
              color="error"
              onClick={onDeleteConfirm}
              disabled={isSubmitting}
            >
              Delete
            </Button>
          }
        />
      </>
    );
  }
);
