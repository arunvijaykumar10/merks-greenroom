import type { RootState } from 'src/redux/store';

import _ from 'lodash';
import { z } from 'zod';
import dayjs from 'dayjs';
import { useSelector } from 'react-redux';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useMemo, useState, useEffect, forwardRef, useCallback, useImperativeHandle } from 'react';

import { Button, TableCell } from '@mui/material';

import { fCurrency } from 'src/utils/format-number';

import {
  useCreatePayeePayratesMutation,
  useUpdatePayeePayratesMutation,
  useDeletePayeePayratesMutation,
} from 'src/pages/admin/payees/api';

import { ConfirmDialog } from 'src/components/custom-dialog';
import {
  AmountField,
  CostCodeField,
  PayPeriodField,
  EarningCodeField,
  payPeriodOptions,
  earningCodeOptions,
} from 'src/components/form-fields';

import { createPaymentRateSchema } from 'src/sections/admin/payees/utils/schemas/paymentRatesSchema';
import { getPaymentRateDefaultValues } from 'src/sections/admin/payees/utils/defaultValues/getPaymentRatesDefaultValues';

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

export const PaymentRateForm = createPaymentRateSchema();
export const PaymentRatesForm = z.object({
  payment_rates: z.array(createPaymentRateSchema()).optional().default([]),
});
export type PaymentRateFormData = z.infer<typeof PaymentRateForm>;
export type PaymentRatesFormData = z.infer<typeof PaymentRatesForm>;

interface PayeePaymentRatesSectionProps {
  payeeId?: number;
  isRepresentativeDialog: boolean;
  principalsPayeeId?: number;
  isNavigating?: boolean;
}

export const PayeePaymentRatesSection = forwardRef<
  {
    validate: () => Promise<boolean>;
    submit: (payeeId?: number) => Promise<void>;
    isEditing: () => boolean;
  },
  PayeePaymentRatesSectionProps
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
    const [hasAutoCreated, setHasAutoCreated] = useState(false);
    const [hideBanner, setHideBanner] = useState(false);

    const hasClassCodes = useSelector((state: RootState) => state.app.company?.has_class_codes);
    const { payeeData, isLoading, currentCompanyId } = usePayeeData(payeeId);

    const {
      unionConfiguration,
      currentUnionConfig,
      hasJobTitleChanged,
      currentHasNoJobTitle,
      hasUnionTransition,
      jobTitleId,
      isUnionMember,
    } = useUnionConfiguration({ payeeId, configType: 'payment_rates' });

    const {
      isCompanyUnionTransitionPending,
      isPayRateAcknowledged,
      handleAcknowledge,
      acknowledgment,
      isUnionAcknowledged,
    } = useUnionTransitionAcknowledgement(payeeId);

    const [createPayRate] = useCreatePayeePayratesMutation();
    const [updatePayRate] = useUpdatePayeePayratesMutation();
    const [deletePayRate] = useDeletePayeePayratesMutation();

    const editMethods = useForm({
      resolver: zodResolver(PaymentRateForm),
      defaultValues: getPaymentRateDefaultValues(),
      mode: 'onChange',
    });

    const addMethods = useForm<PaymentRatesFormData>({
      resolver: zodResolver(PaymentRatesForm),
      defaultValues: { payment_rates: [] },
      mode: 'onChange',
    });

    const paymentRates = useMemo(
      () =>
        _.sortBy(payeeData?.data?.engagement?.payee_rates || [], 'id').map((rate) => ({
          ...rate,
          config_type:
            rate.effective_start_date === currentUnionConfig?.effective_start_date
              ? 'current'
              : 'previous',
        })),
      [payeeData?.data?.engagement?.payee_rates, currentUnionConfig]
    );

    const getExcludedCostCodes = (currentEarningCode?: string | null, currentIndex?: number) => {
      if (currentEarningCode !== 'salary_performance') return [];

      const existingRates = paymentRates
        .filter((rate) => rate.earning_code === 'salary_performance' && rate.cost_code)
        .map((rate) => rate.cost_code!);

      const newRatesWithSalaryPerformance = newRows
        .filter((row, index) => {
          if (currentIndex !== undefined && index === currentIndex) return false;
          return row.data.earning_code === 'salary_performance' && row.data.cost_code;
        })
        .map((row) => row.data.cost_code!);

      return [...existingRates, ...newRatesWithSalaryPerformance];
    };

    const {
      newRows,
      isAddSubmitting,
      editingId,
      confirmDeleteOpen,
      isSubmitting,
      handleEdit,
      handleSave,
      handleAddRow: baseHandleAddRow,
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
      items: paymentRates,
      getDefaultValues: (item) => {
        const defaults = getPaymentRateDefaultValues(item);
        const config =
          item?.config_type === 'current' || !item
            ? (unionConfiguration.current as { isUnion: boolean; weeklyMinimum: string | null })
            : (unionConfiguration.previous as { isUnion: boolean; weeklyMinimum: string | null });

        if (config.weeklyMinimum) {
          defaults.minAmount = config.weeklyMinimum;
          if (!item) defaults.amount = config.weeklyMinimum;
        }
        if (config.isUnion) defaults.period = 'weekly';
        return defaults;
      },
      editMethods,
      addMethods,
      arrayFieldName: 'payment_rates',
      onEdit: (item, defaults) => {
        const config =
          item?.config_type === 'current'
            ? (unionConfiguration.current as { isUnion: boolean; weeklyMinimum: string | null })
            : (unionConfiguration.previous as { isUnion: boolean; weeklyMinimum: string | null });

        if (config.weeklyMinimum) defaults.minAmount = config.weeklyMinimum;
        if (config.isUnion) defaults.period = 'weekly';
      },
      onSave: async (data: PaymentRateFormData, editingIdParam: number) => {
        await updatePayRate({
          company_id: currentCompanyId,
          payee_id: payeeId!,
          pay_rate_id: editingIdParam,
          payee_pay_rate: {
            amount: _.toNumber(data.amount),
            period: data.period || '',
            earning_code: data.earning_code || '',
            cost_code: data.cost_code || '',
          },
        }).unwrap();
      },
      onDelete: async (id: number) => {
        await deletePayRate({
          company_id: currentCompanyId,
          payee_id: payeeId!,
          pay_rate_id: id,
        }).unwrap();
      },
      onCreate: async (data: PaymentRatesFormData) => {
        const { payment_rates = [] } = data;
        if (_.size(payment_rates) > 0) {
          await createPayRate({
            company_id: currentCompanyId,
            payee_id: payeeId!,
            pay_rates: _.map(payment_rates, (rate, index) => ({
              amount: _.toNumber(rate.amount),
              period: rate.period || '',
              earning_code: rate.earning_code || '',
              cost_code: rate.cost_code || '',
              classification: _.size(paymentRates) === 0 && index === 0 ? 'default' : 'other',
            })),
          }).unwrap();

          // Auto-acknowledge after successful creation during transition
          if (isCompanyUnionTransitionPending && !isPayRateAcknowledged) {
            await handleAcknowledge('pay_rate');
          }
        }
      },
      canAddMore: !!jobTitleId,
      maxAddError: 'Maximum 10 payment rates allowed',
    });

    useImperativeHandle(ref, getImperativeHandle);

    const handleAddPaymentRates = useCallback(() => {
      setHideBanner(true);
      baseHandleAddRow();
    }, [baseHandleAddRow]);

    useEffect(() => {
      if (
        isUnionMember &&
        _.size(paymentRates) === 0 &&
        _.size(newRows) === 0 &&
        unionConfiguration.current.weeklyMinimum &&
        !hasAutoCreated
      ) {
        baseHandleAddRow();
        setHasAutoCreated(true);
      }
    }, [
      isUnionMember,
      paymentRates,
      newRows,
      unionConfiguration,
      hasAutoCreated,
      baseHandleAddRow,
    ]);

    if (isLoading || isNavigating) {
      return (
        <TableSectionSkeleton
          columns={['Amount', 'Pay Frequency', 'Earning Code']}
          hasClassCodes={hasClassCodes}
        />
      );
    }

    return (
      <>
        <EditableTableSectionLayout
          title="Payment Rates"
          isLoading={isLoading}
          hasData={_.size(paymentRates) > 0 || _.size(newRows) > 0}
          emptyTitle={
            jobTitleId ? 'No payment rates configured' : 'Job title required to add payment rates'
          }
          isSubmitting={isSubmitting || isAddSubmitting}
          onSave={handleSaveAll}
          onCancel={handleCancel}
          onAddRow={jobTitleId ? handleAddPaymentRates : undefined}
          addButtonText={`Add Rate (${_.size(paymentRates) + _.size(newRows)}/10)`}
          addButtonDisabled={
            !jobTitleId ||
            _.size(paymentRates) + _.size(newRows) >= 10 ||
            (Boolean(acknowledgment) &&
              isCompanyUnionTransitionPending &&
              (!isUnionAcknowledged || !isPayRateAcknowledged))
          }
          showSaveButtons={_.size(newRows) > 0}
        >
          {isCompanyUnionTransitionPending && acknowledgment && !hideBanner && (
            <UnionTransitionBanner
              sectionType="pay_rate"
              isAcknowledged={isPayRateAcknowledged || false}
              onAcknowledge={handleAcknowledge}
              onUpdate={handleAddPaymentRates}
              isUnionAcknowledged={isUnionAcknowledged}
              hasJobTitleChanged={hasJobTitleChanged}
              currentHasNoJobTitle={currentHasNoJobTitle}
            />
          )}
          {_.size(paymentRates) || _.size(newRows) ? (
            <CrudTable
              columns={[
                { label: 'Amount', minWidth: 120 },
                { label: 'Pay Frequency', minWidth: 140 },
                { label: 'Earning Code', minWidth: 140 },
                ..._.compact([hasClassCodes && { label: 'Cost Code', minWidth: 120 }]),
                ...(hasUnionTransition ? [{ label: 'Effective Date', minWidth: 120 }] : []),
                { label: 'Actions', align: 'right', width: 100 },
              ]}
            >
              {_.map(paymentRates, (rate) => {
                const isEditing = editingId === rate.id;

                return (
                  <CrudTableRow
                    key={rate.id}
                    isEditing={isEditing}
                    isSubmitting={isSubmitting}
                    onSave={handleSave}
                    onCancelEdit={onCancelEdit}
                    onEdit={() => handleEdit(rate)}
                    onDelete={
                      rate.id && rate.classification !== 'default'
                        ? () => rate.id && onDeleteClick(rate.id)
                        : undefined
                    }
                  >
                    <CrudTableCell
                      isEditing={isEditing}
                      methods={editMethods}
                      editForm={<AmountField name="amount" size="small" />}
                      displayValue={
                        <TextCell
                          value={rate.amount ? fCurrency(rate.amount) : undefined}
                          fontWeight={500}
                        />
                      }
                    />
                    <CrudTableCell
                      isEditing={isEditing}
                      methods={editMethods}
                      editForm={
                        <PayPeriodField name="period" size="small" disabled={isUnionMember} />
                      }
                      displayValue={
                        <SecondaryTextCell
                          value={
                            _.find(payPeriodOptions, (opt) => opt.value === rate.period)?.label ||
                            rate.period
                          }
                        />
                      }
                    />
                    <CrudTableCell
                      isEditing={isEditing}
                      methods={editMethods}
                      editForm={<EarningCodeField name="earning_code" size="small" />}
                      displayValue={
                        <TextCell
                          value={
                            _.find(earningCodeOptions, (opt) => opt.value === rate.earning_code)
                              ?.label || rate.earning_code
                          }
                          color="text.secondary"
                        />
                      }
                    />
                    {hasClassCodes && (
                      <CrudTableCell
                        isEditing={isEditing}
                        methods={editMethods}
                        editForm={
                          <CostCodeField
                            name="cost_code"
                            size="small"
                            excludedCodes={getExcludedCostCodes(
                              editMethods.watch('earning_code') || ''
                            )}
                          />
                        }
                        displayValue={<TextCell value={rate.cost_code} color="text.secondary" />}
                      />
                    )}
                    {hasUnionTransition && (
                      <CrudTableCell
                        isEditing={false}
                        displayValue={
                          <TextCell
                            value={
                              rate.effective_start_date
                                ? dayjs(rate.effective_start_date).format('MMM DD, YYYY')
                                : '-'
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
                  onCancelNewRow={() => handleDeleteNewRow(index)}
                >
                  <CrudTableCell
                    isEditing={false}
                    methods={addMethods}
                    editForm={<AmountField name={`payment_rates.${index}.amount`} size="small" />}
                  />
                  <CrudTableCell
                    isEditing={false}
                    methods={addMethods}
                    editForm={
                      <PayPeriodField
                        name={`payment_rates.${index}.period`}
                        size="small"
                        disabled={isUnionMember}
                      />
                    }
                  />
                  <CrudTableCell
                    isEditing={false}
                    methods={addMethods}
                    editForm={
                      <EarningCodeField name={`payment_rates.${index}.earning_code`} size="small" />
                    }
                  />
                  {hasClassCodes && (
                    <CrudTableCell
                      isEditing={false}
                      methods={addMethods}
                      editForm={
                        <CostCodeField
                          name={`payment_rates.${index}.cost_code`}
                          size="small"
                          excludedCodes={getExcludedCostCodes(
                            addMethods.watch(`payment_rates.${index}.earning_code`) || '',
                            index
                          )}
                        />
                      }
                    />
                  )}
                  {hasUnionTransition && <TableCell />}
                </CrudTableRow>
              ))}
            </CrudTable>
          ) : null}
        </EditableTableSectionLayout>

        <ConfirmDialog
          open={confirmDeleteOpen}
          onClose={onDeleteCancel}
          title="Delete Payment Rate"
          content="Are you sure you want to delete this payment rate? This action cannot be undone."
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
