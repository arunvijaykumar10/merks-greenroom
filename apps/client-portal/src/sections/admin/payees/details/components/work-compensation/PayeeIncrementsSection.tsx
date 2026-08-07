import type { PayeeAdjustment } from 'src/pages/admin/payees/types';

import _ from 'lodash';
import { z } from 'zod';
import dayjs from 'dayjs';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useMemo, useState, forwardRef, useImperativeHandle } from 'react';

import { Button, TableCell } from '@mui/material';

import { fCurrency } from 'src/utils/format-number';

import {
  useCreatePayeeAdjustmentsMutation,
  useUpdatePayeeAdjustmentsMutation,
  useDeletePayeeAdjustmentsMutation,
} from 'src/pages/admin/payees/api';

import { ConfirmDialog } from 'src/components/custom-dialog';
import {
  AmountField,
  FrequencyField,
  frequencyOptions,
  RHFTypeaheadField,
  CustomRHFAutoComplete,
} from 'src/components/form-fields';

import { createIncrementSchema } from 'src/sections/admin/payees/utils/schemas/incrementsSchema';
import { getIncrementDefaultValues } from 'src/sections/admin/payees/utils/defaultValues/getIncrementsDefaultValues';

import { usePayeeData } from '../../hooks';
import { useUnionTransitionAcknowledgement } from '../../hooks/useUnionTransitionAcknowledgement';
import {
  CrudTable,
  CrudTableRow,
  UnionTransitionBanner,
  EditableTableSectionLayout,
} from '../shared';
import {
  TextCell,
  CrudTableCell,
  SecondaryTextCell,
  useCrudTableSection,
  TableSectionSkeleton,
  useUnionConfiguration,
} from './shared';

type UnionConfig = {
  isUnion: boolean;
  incrementOptions: Array<{
    id: string;
    label: string;
    minAmount: string;
    frequency: string;
  }>;
};

interface IncrementEditFormProps {
  increment: PayeeAdjustment & { config_type: 'current' | 'previous' };
  unionConfiguration: { current: UnionConfig; previous: UnionConfig };
  onIncrementChange: (selectedValue: any, increment: any) => void;
}

const IncrementEditForm = ({
  increment,
  unionConfiguration,
  onIncrementChange,
}: IncrementEditFormProps) => {
  const config =
    increment.config_type === 'current' ? unionConfiguration.current : unionConfiguration.previous;
  const options = _.map(config.incrementOptions, (opt) => ({
    id: opt.id,
    label: opt.label,
    value: opt.id,
  }));

  return config.isUnion ? (
    <CustomRHFAutoComplete
      name="increment"
      size="small"
      sx={{ minWidth: 120 }}
      options={options}
      onChange={(event, newValue) => {
        onIncrementChange(newValue, increment);
      }}
    />
  ) : (
    <RHFTypeaheadField
      name="increment"
      size="small"
      sx={{ minWidth: 120 }}
      showOptionsOnClick
      options={options}
    />
  );
};

interface FrequencyEditFormProps {
  increment: PayeeAdjustment & { config_type: 'current' | 'previous' };
  unionConfiguration: { current: UnionConfig; previous: UnionConfig };
  editMethods: any;
}

const FrequencyEditForm = ({
  increment,
  unionConfiguration,
  editMethods,
}: FrequencyEditFormProps) => {
  const config =
    increment.config_type === 'current' ? unionConfiguration.current : unionConfiguration.previous;
  const selectedIncrement = editMethods.watch('increment');
  const selectedIncrementValue = _.isPlainObject(selectedIncrement)
    ? selectedIncrement.value
    : selectedIncrement;
  const option = _.find(
    config.incrementOptions,
    (opt) => opt.id === selectedIncrementValue || opt.label === selectedIncrementValue
  );

  return (
    <FrequencyField
      name="frequency"
      size="small"
      disabled={config.isUnion}
      defaultFrequency={option?.frequency}
    />
  );
};

export const IncrementForm = createIncrementSchema();
export const IncrementsForm = z.object({
  increments: z.array(createIncrementSchema()).optional().default([]),
});
export type IncrementFormData = z.infer<typeof IncrementForm>;
export type IncrementsFormData = z.infer<typeof IncrementsForm>;

interface PayeeIncrementsSectionProps {
  payeeId?: number;
  isRepresentativeDialog: boolean;
  principalsPayeeId?: number;
  isNavigating?: boolean;
}

export const PayeeIncrementsSection = forwardRef<
  {
    validate: () => Promise<boolean>;
    submit: (payeeId?: number) => Promise<void>;
    isEditing: () => boolean;
  },
  PayeeIncrementsSectionProps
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
    const [hideBanner, setHideBanner] = useState(false);

    const { payeeData, isLoading, currentCompanyId } = usePayeeData(payeeId);

    const {
      unionConfiguration,
      currentUnionConfig,
      hasJobTitleChanged,
      currentHasNoJobTitle,
      hasUnionTransition,
    } = useUnionConfiguration({ payeeId, configType: 'increments' });

    const {
      isCompanyUnionTransitionPending,
      isIncrementAcknowledged,
      handleAcknowledge,
      acknowledgment,
      isUnionAcknowledged,
    } = useUnionTransitionAcknowledgement(payeeId);

    const [createAdjustment] = useCreatePayeeAdjustmentsMutation();
    const [updateAdjustment] = useUpdatePayeeAdjustmentsMutation();
    const [deleteAdjustment] = useDeletePayeeAdjustmentsMutation();

    const editMethods = useForm<IncrementFormData>({
      resolver: zodResolver(IncrementForm),
      defaultValues: getIncrementDefaultValues(),
      mode: 'onChange',
    });

    const addMethods = useForm<IncrementsFormData>({
      resolver: zodResolver(IncrementsForm),
      defaultValues: { increments: [] },
      mode: 'onChange',
    });

    const increments = useMemo(
      () =>
        _.sortBy(
          _.filter(
            payeeData?.data?.engagement?.payee_adjustments || [],
            (adj): adj is PayeeAdjustment => adj.adjustment_type === 'increment'
          ),
          'id'
        ).map((increment) => ({
          ...increment,
          config_type:
            increment.effective_start_date === currentUnionConfig?.effective_start_date
              ? ('current' as const)
              : ('previous' as const),
        })),
      [payeeData?.data?.engagement?.payee_adjustments, currentUnionConfig]
    );

    const incrementOptions = useMemo(
      () => [
        ...unionConfiguration.current.incrementOptions,
        ...unionConfiguration.previous.incrementOptions,
      ],
      [unionConfiguration]
    );

    const availableIncrementOptions = useMemo(() => {
      const usedIncrements = new Set(_.map(increments, 'category'));

      const filtered = _.filter(
        incrementOptions,
        (opt) => !usedIncrements.has(opt.id) && !usedIncrements.has(opt.label)
      );
      return filtered;
    }, [increments, incrementOptions]);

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
      items: increments,
      getDefaultValues: (item) => {
        const config =
          item?.config_type === 'current'
            ? unionConfiguration.current
            : unionConfiguration.previous;
        const minAmount = _.find(config.incrementOptions, { label: item?.category })?.minAmount;
        const defaults = getIncrementDefaultValues({ increment: item, minAmount });
        if (config.isUnion) defaults.frequency = 'weekly';
        if (minAmount) {
          defaults.minAmount = _.toNumber(minAmount);
        }
        return defaults;
      },
      editMethods,
      addMethods,
      arrayFieldName: 'increments',
      onEdit: (item, defaults) => {
        const config =
          item?.config_type === 'current'
            ? unionConfiguration.current
            : unionConfiguration.previous;

        const minAmount = _.find(config.incrementOptions, { label: item?.category })?.minAmount;
        const updatedDefaults = getIncrementDefaultValues({ increment: item, minAmount });
        // Set the increment field to match the option format
        if (item?.category) {
          const matchingOption = _.find(config.incrementOptions, { label: item.category });
          if (matchingOption) {
            updatedDefaults.increment = matchingOption.label;
          }
        }
        Object.assign(defaults, updatedDefaults);
        if (config.isUnion) defaults.frequency = 'weekly';
      },
      onSave: async (data: IncrementFormData, editingIdParam: number) => {
        await updateAdjustment({
          company_id: currentCompanyId,
          payee_id: payeeId!,
          adjustment_id: editingIdParam,
          adjustment: _.omitBy(
            {
              adjustment_type: 'increment',
              category: data.increment || '',
              amount: _.toNumber(data.amount),
              frequency: data.frequency || '',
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
      onCreate: async (data: IncrementsFormData) => {
        const { increments: incrementsData = [] } = data;
        if (_.size(incrementsData) > 0) {
          await createAdjustment({
            company_id: currentCompanyId,
            payee_id: payeeId!,
            adjustments: _.map(incrementsData, (increment) =>
              _.omitBy(
                {
                  adjustment_type: 'increment',
                  category: increment.increment || '',
                  amount: _.toNumber(increment.amount),
                  frequency: increment.frequency || '',
                },
                _.isUndefined
              )
            ),
          }).unwrap();

          // Auto-acknowledge after successful creation during transition
          if (isCompanyUnionTransitionPending && !isIncrementAcknowledged) {
            await handleAcknowledge('increment');
          }
        }
      },
    });

    useImperativeHandle(ref, getImperativeHandle);
    const handleEditIncrementChange = (selectedValue: any, increment: any) => {
      if (selectedValue) {
        const config =
          increment.config_type === 'current'
            ? unionConfiguration.current
            : unionConfiguration.previous;
        const option = _.find(config.incrementOptions, (opt) => opt.label === selectedValue.label);
        if (option?.minAmount) {
          const minAmountNum = _.toNumber(option.minAmount);
          editMethods.setValue('amount', minAmountNum, { shouldValidate: true, shouldDirty: true });
          editMethods.setValue('minAmount', minAmountNum, {
            shouldValidate: true,
            shouldDirty: true,
          });
          editMethods.setValue('frequency', option.frequency, {
            shouldValidate: true,
            shouldDirty: true,
          });
        }
      }
    };

    const handleAddIncrementChange = (selectedValue: any, index: number) => {
      if (selectedValue) {
        // New increments always use current configuration
        const currentConfig = unionConfiguration.current;
        const option = _.find(
          currentConfig.incrementOptions,
          (opt) => opt.label === selectedValue.label
        );
        if (option?.minAmount) {
          const minAmountNum = _.toNumber(option.minAmount);
          addMethods.setValue(`increments.${index}.amount`, minAmountNum);
          addMethods.setValue(`increments.${index}.minAmount`, minAmountNum);
          addMethods.setValue(`increments.${index}.frequency`, option.frequency);
        }
      }
    };

    const handleAddIncrements = () => {
      setHideBanner(true);
      handleAddRow();
    };

    if (isLoading || isNavigating) {
      return (
        <TableSectionSkeleton titleWidth={100} columns={['Category', 'Amount', 'Frequency']} />
      );
    }

    return (
      <>
        <EditableTableSectionLayout
          title="Increments"
          isLoading={isLoading}
          hasData={_.size(increments) > 0 || _.size(newRows) > 0}
          emptyTitle={
            incrementOptions.length === 0 && unionConfiguration.current.isUnion
              ? 'No increments available for this union'
              : 'No increments configured'
          }
          isSubmitting={isSubmitting || isAddSubmitting}
          onSave={handleSaveAll}
          onCancel={handleCancel}
          onAddRow={handleAddIncrements}
          addButtonText="Add Increment"
          addButtonDisabled={
            (Boolean(acknowledgment) &&
              isCompanyUnionTransitionPending &&
              (!isUnionAcknowledged || !isIncrementAcknowledged)) ||
            (incrementOptions.length === 0 && unionConfiguration.current.isUnion)
          }
          showSaveButtons={_.size(newRows) > 0}
        >
          {isCompanyUnionTransitionPending && acknowledgment && !hideBanner && (
            <UnionTransitionBanner
              sectionType="increment"
              isAcknowledged={isIncrementAcknowledged || false}
              onAcknowledge={handleAcknowledge}
              onUpdate={handleAddIncrements}
              isUnionAcknowledged={isUnionAcknowledged}
              hasJobTitleChanged={hasJobTitleChanged}
              currentHasNoJobTitle={currentHasNoJobTitle}
            />
          )}
          {_.size(increments) || _.size(newRows) ? (
            <CrudTable
              columns={[
                { label: 'Category', minWidth: 160 },
                { label: 'Amount', minWidth: 120 },
                { label: 'Frequency', minWidth: 140 },
                ...(hasUnionTransition ? [{ label: 'Effective Date', minWidth: 120 }] : []),
                { label: 'Actions', align: 'right', width: 100 },
              ]}
            >
              {_.map(increments, (increment) => {
                const isEditing = editingId === increment.id;

                return (
                  <CrudTableRow
                    key={increment.id}
                    isEditing={isEditing}
                    isSubmitting={isSubmitting}
                    onSave={handleSave}
                    onCancelEdit={onCancelEdit}
                    onEdit={() => handleEdit(increment)}
                    onDelete={
                      increment.id ? () => increment.id && onDeleteClick(increment.id) : undefined
                    }
                  >
                    <CrudTableCell
                      isEditing={isEditing}
                      methods={editMethods}
                      editForm={
                        <IncrementEditForm
                          increment={increment}
                          unionConfiguration={unionConfiguration}
                          onIncrementChange={handleEditIncrementChange}
                        />
                      }
                      displayValue={<TextCell value={increment.category} fontWeight={500} />}
                    />
                    <CrudTableCell
                      isEditing={isEditing}
                      methods={editMethods}
                      editForm={<AmountField name="amount" size="small" />}
                      displayValue={
                        <TextCell
                          value={increment.amount ? fCurrency(increment.amount) : undefined}
                          fontWeight={500}
                        />
                      }
                    />
                    <CrudTableCell
                      isEditing={isEditing}
                      methods={editMethods}
                      editForm={
                        <FrequencyEditForm
                          increment={increment}
                          unionConfiguration={unionConfiguration}
                          editMethods={editMethods}
                        />
                      }
                      displayValue={
                        <SecondaryTextCell
                          value={
                            _.find(frequencyOptions, (opt) => opt.value === increment.frequency)
                              ?.label || increment.frequency
                          }
                        />
                      }
                    />
                    {hasUnionTransition && (
                      <CrudTableCell
                        isEditing={false}
                        displayValue={
                          <TextCell
                            value={
                              increments[0]?.effective_start_date
                                ? dayjs(increments[0]?.effective_start_date).format('MMM DD, YYYY')
                                : null
                            }
                            color="text.secondary"
                          />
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
                  onCancelNewRow={() => handleDeleteNewRow(Number(row.id))}
                >
                  <CrudTableCell
                    isEditing={false}
                    methods={addMethods}
                    editForm={
                      unionConfiguration.current.isUnion ? (
                        <CustomRHFAutoComplete
                          name={`increments.${index}.increment`}
                          size="small"
                          options={_.map(availableIncrementOptions, (opt) => ({
                            id: opt.id,
                            label: opt.label,
                            value: opt.id,
                          }))}
                          onChange={(event, newValue) => {
                            handleAddIncrementChange(newValue, index);
                          }}
                        />
                      ) : (
                        <RHFTypeaheadField
                          name={`increments.${index}.increment`}
                          size="small"
                          showOptionsOnClick
                          options={_.map(availableIncrementOptions, (opt) => ({
                            id: opt.id,
                            label: opt.label,
                            value: opt.id,
                          }))}
                        />
                      )
                    }
                  />
                  <CrudTableCell
                    isEditing={false}
                    methods={addMethods}
                    editForm={<AmountField name={`increments.${index}.amount`} size="small" />}
                  />
                  <CrudTableCell
                    isEditing={false}
                    methods={addMethods}
                    editForm={
                      <FrequencyField
                        name={`increments.${index}.frequency`}
                        size="small"
                        disabled={unionConfiguration.current.isUnion}
                        defaultFrequency={(() => {
                          const selectedIncrement = addMethods.getValues(
                            `increments.${index}.increment`
                          );
                          if (!selectedIncrement) return undefined;
                          const option = _.find(
                            availableIncrementOptions,
                            (opt) => opt.label === (selectedIncrement as any).label
                          );
                          return option?.frequency ? String(option.frequency) : undefined;
                        })()}
                      />
                    }
                  />
                  {hasUnionTransition && <TableCell />}
                </CrudTableRow>
              ))}
            </CrudTable>
          ) : null}
        </EditableTableSectionLayout>

        <ConfirmDialog
          open={confirmDeleteOpen}
          onClose={onDeleteCancel}
          title="Delete Increment"
          content="Are you sure you want to delete this increment? This action cannot be undone."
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
