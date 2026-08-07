import type {
  PayrollSalaryAdjustment,
  SalaryAdjustmentCategory,
  SalaryAdjustmentMutationParams,
  EditSalaryAdjustmentMutationParams,
} from 'src/pages/admin/payroll/types';

import _ from 'lodash';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useMemo, useState, useEffect, useCallback } from 'react';

import {
  Box,
  Stack,
  Table,
  Button,
  Drawer,
  Divider,
  TableRow,
  TableBody,
  TableCell,
  TextField,
  IconButton,
  Typography,
} from '@mui/material';

import { useSearchParams } from 'src/routes/hooks';

import { fCurrency } from 'src/utils/format-number';
import { getFormChanges } from 'src/utils/form/getFormChanges';

import { useSelector } from 'src/redux/store';
import { selectCurrentCompanyId } from 'src/redux/slice/selectors';
import { useGetSalaryAdjustmentCategoriesQuery } from 'src/pages/admin/payroll/api';

import { toast } from 'src/components/snackbar';
import { Iconify } from 'src/components/iconify';
import { ConfirmDialog } from 'src/components/custom-dialog';
import { Form, RHFAutocomplete } from 'src/components/hook-form';
import { TableHeadCustom } from 'src/components/table/table-head-custom';
import { UnitField, AmountField, CostCodeField } from 'src/components/form-fields';

import { useAuthContext } from 'src/auth/hooks';

import {
  createPayrollSalaryAdjustmentSchema,
  type PayrollSalaryAdjustmentFormSchema,
} from './schema';

// Helper function to format rate
const formatRate = (rate: string | number): number => {
  if (typeof rate === 'number') return rate;
  return _.toNumber(rate);
};

type AdjustmentCategory = 'earning' | 'deduction';

interface SalaryAdjustmentOption {
  id: number;
  label: string;
  category: AdjustmentCategory;
}

interface PayrollSalaryAdjustmentFormProps {
  open: boolean;
  onClose: () => void;
  entityId?: number;
  editData?: Omit<PayrollSalaryAdjustment, 'prorate_data'> | null;
  onAdd?: (params: SalaryAdjustmentMutationParams) => Promise<boolean>;
  onEdit?: (params: EditSalaryAdjustmentMutationParams) => Promise<boolean>;
  classCode: string;
  prorateSection: PayrollSalaryAdjustment['prorate_data'];
  hasProrate: boolean;
}

const mapCategoryTypeToAdjustmentCategory = (categoryType: string): AdjustmentCategory => {
  const deductionTypes = ['penalty', 'lateness'];
  return deductionTypes.includes(categoryType) ? 'deduction' : 'earning';
};

const createSalaryAdjustmentPayload = ({
  currentCompanyId,
  payrollRunId,
  entityId,
  selectedOption,
  formData,
  classCode,
}: {
  currentCompanyId: number | null;
  payrollRunId: number;
  entityId: number;
  selectedOption: SalaryAdjustmentOption;
  formData: PayrollSalaryAdjustmentFormSchema;
  classCode: string;
}): SalaryAdjustmentMutationParams => ({
  companyId: currentCompanyId || 0,
  payrollRunId,
  payrollLineItemId: entityId,
  payroll_salary_adjustment: {
    salary_adjustment_category_id: selectedOption.id,
    rate: _.toString(formData.adjustmentSection.rate),
    units: formData.adjustmentSection.units,
    cost_code: formData.adjustmentSection.cost_code,
    class_code: classCode,
    prorate_data: {
      prorate: _.toString(formData.prorateSection.prorate),
      rate: _.toString(formData.prorateSection.rate),
      units: formData.prorateSection.units,
      cost_code: formData.prorateSection.cost_code,
      class_code: formData.prorateSection.class_code,
    },
  },
});

export const PayrollSalaryAdjustmentForm = ({
  open,
  onClose,
  entityId,
  editData,
  hasProrate,
  prorateSection,
  onAdd,
  onEdit,
  classCode,
}: PayrollSalaryAdjustmentFormProps) => {
  const searchParams = useSearchParams();
  const payrollRunId = searchParams.get('id');
  const currentCompanyId = useSelector(selectCurrentCompanyId);
  const { currentCompany } = useAuthContext();

  const [isLoading, setIsLoading] = useState(false);
  const [showConfirmDialog, setShowConfirmDialog] = useState(false);

  const hasClassCodes = useMemo(() => currentCompany?.has_class_codes || false, [currentCompany]);

  const { data: categoriesData } = useGetSalaryAdjustmentCategoriesQuery(
    {
      companyId: currentCompanyId,
      payrollRunId: Number(payrollRunId),
    },
    {
      skip: !currentCompanyId || !payrollRunId,
    }
  );

  const salaryAdjustmentOptions = useMemo((): SalaryAdjustmentOption[] => {
    if (!categoriesData?.data) return [];
    return _.map(categoriesData.data, (category: SalaryAdjustmentCategory) => ({
      id: category.id,
      label: category.name,
      category: mapCategoryTypeToAdjustmentCategory(category.category_type),
    }));
  }, [categoriesData?.data]);

  const defaultValues = useMemo((): PayrollSalaryAdjustmentFormSchema => {
    const prorateData = {
      rate: formatRate(prorateSection?.rate || ''),
      units: prorateSection?.units || '',
      cost_code: prorateSection?.cost_code || '',
      class_code: prorateSection?.class_code || '',
      prorate: formatRate(prorateSection?.prorate || ''),
    };

    if (editData) {
      return {
        adjustmentSection: {
          category: editData.category,
          rate: formatRate(editData.rate),
          units: String(editData.units),
          class_code: classCode || '',
          cost_code: hasClassCodes ? editData.cost_code || prorateSection?.cost_code || '' : '',
        },
        prorateSection: prorateData,
      };
    }

    return {
      adjustmentSection: {
        category: '',
        rate: formatRate(prorateSection?.prorate || ''),
        units: '',
        class_code: classCode || '',
        cost_code: hasClassCodes ? prorateSection?.cost_code || '' : '',
      },
      prorateSection: prorateData,
    };
  }, [editData, prorateSection, classCode, hasClassCodes]);

  const methods = useForm<PayrollSalaryAdjustmentFormSchema>({
    resolver: zodResolver(createPayrollSalaryAdjustmentSchema(prorateSection?.rate, hasClassCodes)),
    defaultValues,
    mode: 'onChange',
  });

  const { handleSubmit, watch, setValue, reset, trigger } = methods;
  const watchedValues = watch();

  useEffect(() => {
    reset(defaultValues);
  }, [reset, defaultValues]);

  const hasFormChanged = useCallback(() => {
    const isAdjustmentChanged = getFormChanges({
      defaultValues: defaultValues.adjustmentSection,
      formValues: watchedValues.adjustmentSection,
    });
    const isProrateChanged = getFormChanges({
      defaultValues: defaultValues.prorateSection,
      formValues: watchedValues.prorateSection,
    });
    return !_.isEmpty(isAdjustmentChanged) || !_.isEmpty(isProrateChanged);
  }, [
    defaultValues.adjustmentSection,
    defaultValues.prorateSection,
    watchedValues.adjustmentSection,
    watchedValues.prorateSection,
  ]);

  const handleClose = useCallback(() => {
    if (hasFormChanged()) {
      setShowConfirmDialog(true);
    } else {
      reset();
      onClose();
    }
  }, [hasFormChanged, reset, onClose]);

  const handleConfirmClose = useCallback(() => {
    reset();
    setShowConfirmDialog(false);
    onClose();
  }, [reset, onClose]);

  const handleProrate = useCallback(async () => {
    try {
      const isValid = await trigger(['prorateSection.rate', 'prorateSection.units']);

      if (!isValid) {
        toast.error('Please fill in all required fields');
        return;
      }

      const { rate, units } = watchedValues.prorateSection;
      const rateNum = Number(rate);
      const unitNum = Number(units);

      if (!Number.isFinite(rateNum) || !Number.isFinite(unitNum)) {
        toast.error('Please enter valid numbers');
        return;
      }

      if (unitNum === 0) {
        toast.error('Unit cannot be zero');
        return;
      }

      const prorated = rateNum / unitNum;
      const proratedStr = String(prorated);
      setValue('adjustmentSection.rate', formatRate(proratedStr));
      setValue('prorateSection.prorate', formatRate(proratedStr));
    } catch (error) {
      console.error('Prorate calculation failed:', error);
      toast.error('Failed to calculate prorate value');
    }
  }, [trigger, watchedValues.prorateSection, setValue]);

  const getSelectedOption = useCallback(
    () =>
      salaryAdjustmentOptions.find((opt) => opt.label === watchedValues.adjustmentSection.category),
    [salaryAdjustmentOptions, watchedValues.adjustmentSection.category]
  );

  const createAddPayload = useCallback(
    (
      selectedOption: SalaryAdjustmentOption,
      formData: PayrollSalaryAdjustmentFormSchema
    ): SalaryAdjustmentMutationParams =>
      createSalaryAdjustmentPayload({
        currentCompanyId,
        payrollRunId: Number(payrollRunId),
        entityId: entityId!,
        selectedOption,
        formData,
        classCode,
      }),
    [currentCompanyId, payrollRunId, entityId, classCode]
  );

  const createEditPayload = useCallback(
    (
      selectedOption: SalaryAdjustmentOption,
      formData: PayrollSalaryAdjustmentFormSchema,
      salaryAdjustmentId: number
    ): EditSalaryAdjustmentMutationParams => ({
      ...createSalaryAdjustmentPayload({
        currentCompanyId,
        payrollRunId: Number(payrollRunId),
        entityId: entityId!,
        selectedOption,
        formData,
        classCode,
      }),
      salaryAdjustmentId,
    }),
    [currentCompanyId, payrollRunId, entityId, classCode]
  );

  const onSubmit = useCallback(
    async (formData: PayrollSalaryAdjustmentFormSchema) => {
      const selectedOption = getSelectedOption();
      if (!selectedOption) {
        toast.error('Please select an adjustment category');
        return;
      }

      if (!hasFormChanged()) {
        reset();
        onClose();
        return;
      }

      setIsLoading(true);
      try {
        let success = false;
        if (editData?.id && onEdit) {
          success = await onEdit(createEditPayload(selectedOption, formData, editData.id));
        } else if (onAdd) {
          success = await onAdd(createAddPayload(selectedOption, formData));
        }

        if (success) {
          toast.success(
            editData?.id
              ? 'Salary adjustment updated successfully'
              : 'Salary adjustment added successfully'
          );
          reset();
          onClose();
        } else {
          toast.error('Failed to save salary adjustment');
        }
      } catch (error) {
        console.error('Failed to save salary adjustment:', error);
        toast.error('Failed to save salary adjustment');
      } finally {
        setIsLoading(false);
      }
    },
    [
      getSelectedOption,
      hasFormChanged,
      reset,
      onClose,
      editData?.id,
      onEdit,
      onAdd,
      createAddPayload,
      createEditPayload,
    ]
  );

  const availableOptions = useMemo(() => salaryAdjustmentOptions, [salaryAdjustmentOptions]);

  const showAdjustmentForm = useMemo(
    () => !!watchedValues.prorateSection.prorate && !!watchedValues.adjustmentSection.category,
    [watchedValues.prorateSection.prorate, watchedValues.adjustmentSection.category]
  );

  const actionText = editData?.id ? 'Update Adjustment' : 'Save Adjustment';
  const buttonText = isLoading ? 'Saving...' : actionText;

  const getTableHeadCells = useCallback(
    () => [
      { id: 'rate', label: 'Rate' },
      { id: 'unit', label: 'Unit' },
      ...(hasClassCodes ? [{ id: 'code', label: 'Code' }] : []),
      { id: 'class', label: 'Class' },
    ],
    [hasClassCodes]
  );

  return (
    <Drawer
      anchor="right"
      open={open}
      slotProps={{
        paper: { sx: { width: { xs: '100%', sm: 650 }, display: 'flex', flexDirection: 'column' } },
      }}
      onClose={handleClose}
    >
      <Form methods={methods} onSubmit={handleSubmit(onSubmit)}>
        <Box sx={{ p: { xs: 2, sm: 3 }, display: 'flex', flexDirection: 'column', height: '100%' }}>
          <Stack
            direction="row"
            alignItems="center"
            justifyContent="space-between"
            mb={2}
            flexWrap="wrap"
            gap={1}
          >
            <Stack direction="row" alignItems="center" spacing={1}>
              <Typography variant="h6">
                {editData?.id ? 'Edit' : 'Add'} Salary Adjustment
              </Typography>
            </Stack>
            <IconButton onClick={handleClose}>
              <Iconify icon="eva:close-fill" />
            </IconButton>
          </Stack>

          <Typography variant="body2" color="text.secondary" mb={2}>
            Make salary adjustments to this payee&apos;s salary for this pay period only. You can
            make permanent salary adjustments by going to the Payee tab and selecting this payee.
          </Typography>

          <Box sx={{ mb: 3, border: 1, borderColor: 'divider', borderRadius: 1 }}>
            <Typography variant="subtitle2" sx={{ mt: 2, color: 'text.secondary', pl: 2 }}>
              Current Rate Information
            </Typography>
            <Table size="small">
              <TableHeadCustom headCells={getTableHeadCells()} />
              <TableBody>
                <TableRow>
                  <TableCell>
                    <AmountField name="prorateSection.rate" size="small" fullWidth disabled />
                  </TableCell>
                  <TableCell>
                    <UnitField
                      name="prorateSection.units"
                      size="small"
                      fullWidth
                      min={1}
                      disabled={!!editData || hasProrate}
                    />
                  </TableCell>
                  {hasClassCodes && (
                    <TableCell>
                      <CostCodeField
                        name="prorateSection.cost_code"
                        disableClearable
                        size="small"
                        fullWidth
                        value={watchedValues.prorateSection.cost_code}
                        disabled={!!editData || hasProrate}
                      />
                    </TableCell>
                  )}
                  <TableCell>
                    <TextField
                      name="prorateSection.class_code"
                      size="small"
                      fullWidth
                      value={classCode}
                      disabled
                    />
                  </TableCell>
                </TableRow>
              </TableBody>
            </Table>
          </Box>

          <Button
            fullWidth
            variant="contained"
            color="primary"
            sx={{
              mb: 2,
              py: 1.5,
              '&.Mui-disabled': {
                backgroundColor: 'primary.main',
                color: 'primary.contrastText',
                opacity: 0.7,
              },
            }}
            onClick={handleProrate}
            startIcon={<Iconify icon="eva:calculator-outline" />}
            disabled={!!editData?.id || hasProrate}
          >
            Calculate Prorate
          </Button>

          {!!watchedValues.prorateSection.prorate && (
            <Box
              sx={{ mb: 2, p: 2, bgcolor: 'success.lighter', borderRadius: 1, textAlign: 'center' }}
            >
              <Typography variant="subtitle2" color="success.dark">
                Prorated Value:{' '}
                {fCurrency(watchedValues.prorateSection.prorate || prorateSection?.prorate)}
              </Typography>
            </Box>
          )}

          <RHFAutocomplete
            name="adjustmentSection.category"
            label="Adjustment"
            placeholder="Please Select"
            options={availableOptions.map((option) => option.label)}
            disabled={!watchedValues.prorateSection.prorate && !editData?.id}
            sx={{ mb: 1 }}
          />
          {!watchedValues.prorateSection.prorate && !editData?.id && (
            <Typography variant="caption" color="error" sx={{ mb: 2, ml: 2 }}>
              Calculate the Prorate value first before adding an adjustment
            </Typography>
          )}

          {showAdjustmentForm && (
            <Box
              sx={{
                mb: 3,
                p: 2,
                border: 1,
                borderColor: 'divider',
                borderRadius: 1,
                bgcolor: 'grey.50',
              }}
            >
              <Typography variant="subtitle2" sx={{ mb: 2, color: 'text.secondary' }}>
                Adjustment Details
              </Typography>
              <Table size="small">
                <TableHeadCustom headCells={getTableHeadCells()} />
                <TableBody>
                  <TableRow>
                    <TableCell>
                      <AmountField name="adjustmentSection.rate" size="small" fullWidth disabled />
                    </TableCell>
                    <TableCell>
                      <UnitField
                        name="adjustmentSection.units"
                        size="small"
                        fullWidth
                        min={
                          watchedValues.adjustmentSection.category === '+/- Performance'
                            ? -999999
                            : 1
                        }
                      />
                    </TableCell>
                    {hasClassCodes && (
                      <TableCell>
                        <CostCodeField
                          name="adjustmentSection.cost_code"
                          disableClearable
                          size="small"
                          fullWidth
                          value={watchedValues.adjustmentSection.cost_code}
                        />
                      </TableCell>
                    )}
                    <TableCell>
                      <TextField
                        name="adjustmentSection.class_code"
                        size="small"
                        fullWidth
                        disabled
                        value={classCode}
                      />
                    </TableCell>
                  </TableRow>
                </TableBody>
              </Table>
            </Box>
          )}

          <Box sx={{ flexGrow: 1 }} />

          {showAdjustmentForm && (
            <>
              <Divider sx={{ my: 2 }} />
              <Box sx={{ textAlign: 'end', mb: 2 }}>
                <Typography variant="h6" color="text.secondary">
                  Total: $
                  {(
                    Number(watch('adjustmentSection.rate') || 0) *
                    Number(watch('adjustmentSection.units') || 0)
                  ).toFixed(2)}
                </Typography>
              </Box>
              <Divider sx={{ my: 2 }} />
            </>
          )}

          <Button
            fullWidth
            variant="contained"
            size="large"
            type="submit"
            sx={{ mt: 2, py: 1.5 }}
            disabled={isLoading}
          >
            {buttonText}
          </Button>
        </Box>
      </Form>

      <ConfirmDialog
        open={showConfirmDialog}
        onClose={() => setShowConfirmDialog(false)}
        title="Unsaved Changes"
        content="You have unsaved changes. Are you sure you want to close without saving?"
        action={
          <Button variant="contained" color="error" onClick={handleConfirmClose}>
            Close Without Saving
          </Button>
        }
      />
    </Drawer>
  );
};
