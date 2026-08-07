import type { SyntheticEvent } from 'react';
import type {
  PayrollPaymentRates,
  PayrollSalaryAdjustment,
  SalaryAdjustmentQueryParams,
  SalaryAdjustmentMutationParams,
  EditSalaryAdjustmentMutationParams,
} from 'src/pages/admin/payroll/types';

import _ from 'lodash';
import React, { useMemo, useState, useCallback } from 'react';

import {
  Stack,
  Button,
  Collapse,
  TableCell,
  TextField,
  Typography,
  Autocomplete,
} from '@mui/material';

import { useSearchParams } from 'src/routes/hooks';

import { fCurrency } from 'src/utils/format-number';

import { useSelector } from 'src/redux/store';
import { selectCurrentCompanyId } from 'src/redux/slice/selectors';
import {
  useCreateEmployeeSalaryAdjustmentMutation,
  useUpdateEmployeeSalaryAdjustmentMutation,
} from 'src/pages/admin/payroll/api';

import { ConfirmDialog } from 'src/components/custom-dialog';

import { PayrollCellBreakdownView } from '../PayrollCellBreakdownView';
import { PayrollSalaryAdjustmentForm } from '../form/salary-adjustment';

interface PayrollPayRateCellProps {
  row: {
    id: string | number;
    available_pay_rates?: PayrollPaymentRates[];
    salary_adjustments?: {
      total: number;
      breakdown: PayrollSalaryAdjustment[];
    };
  };
  selectedRate: PayrollPaymentRates | null;
  isExpanded: boolean;
  onRateChange: (newValue: PayrollPaymentRates | null) => void;
  deleteMutation?: (params: SalaryAdjustmentQueryParams) => Promise<void>;
  classCode: string;
  companyId: number;
  payrollRunId: number;
}

const formatFrequency = (freq: string): string => {
  const lower = _.toLower(freq);

  if (lower === 'daily') return 'Day';
  if (lower === 'weekly') return 'Week';
  if (lower === 'monthly') return 'Month';

  return _.startCase(_.replace(freq, /ly$/, ''));
};

const formatLabel = (opt: PayrollPaymentRates) =>
  `${fCurrency(opt.pay_rate)}/${formatFrequency(opt.period)}`;

const createProrateSection = (salaryAdjustment: PayrollSalaryAdjustment) => ({
  rate: String(salaryAdjustment.prorate_data?.rate || 0),
  units: String(salaryAdjustment.prorate_data?.units || 1),
  cost_code: salaryAdjustment.prorate_data?.cost_code || '',
  class_code: salaryAdjustment.prorate_data?.class_code || '',
  prorate: String(salaryAdjustment.prorate_data?.prorate || 0),
});

const createEditSalaryAdjustmentData = (salaryAdjustment: PayrollSalaryAdjustment) => ({
  id: salaryAdjustment.id,
  name: salaryAdjustment.name,
  category: salaryAdjustment.category,
  rate: salaryAdjustment.rate,
  units: salaryAdjustment.units,
  amount: salaryAdjustment.amount,
  cost_code: salaryAdjustment.cost_code,
  class_code: salaryAdjustment.class_code,
});

export const PayrollPayRateCell = ({
  row,
  selectedRate,
  isExpanded,
  onRateChange,
  deleteMutation,
  classCode,
  companyId,
}: PayrollPayRateCellProps) => {
  const searchParams = useSearchParams();
  const payrollRunId = searchParams.get('id');
  const currentCompanyId = useSelector(selectCurrentCompanyId);

  const [createSalaryAdjustment] = useCreateEmployeeSalaryAdjustmentMutation();
  const [updateSalaryAdjustment] = useUpdateEmployeeSalaryAdjustmentMutation();

  const options = useMemo(
    () =>
      _.map(row.available_pay_rates || [], (rate) => ({
        ...rate,
        value: rate.id,
        label: formatLabel(rate),
      })),
    [row.available_pay_rates]
  );

  const currentValue = useMemo(
    () => (selectedRate ? _.find(options, (opt) => opt.id === selectedRate.id) || null : null),
    [selectedRate, options]
  );

  const hasProrate = useMemo(
    () =>
      _.some(
        row.salary_adjustments?.breakdown,
        (item) => !_.isEmpty(item.prorate_data) && !item.prorate_data?.auto_populated
      ),
    [row.salary_adjustments]
  );

  const defaultProrateSection = useMemo(() => {
    if (hasProrate) {
      const foundItem = _.find(
        row.salary_adjustments?.breakdown || [],
        (item) => !_.isEmpty(item?.prorate_data) && !item?.prorate_data?.auto_populated
      );
      if (foundItem) {
        return createProrateSection(foundItem);
      }
    }
    return {
      rate: String(selectedRate?.pay_rate || 0),
      units: '1',
      cost_code: selectedRate?.cost_code || '',
      class_code: classCode,
      prorate: '',
    };
  }, [selectedRate, classCode, row, hasProrate]);

  const [confirmDialog, setConfirmDialog] = useState({ open: false, itemId: 0 });
  const [openForm, setOpenForm] = useState(false);
  const [editData, setEditData] = useState<Omit<PayrollSalaryAdjustment, 'prorate_data'> | null>(
    null
  );
  const [prorateSection, setProrateSection] =
    useState<PayrollSalaryAdjustment['prorate_data']>(defaultProrateSection);

  const handleEditSalaryAdjustmentClick = useCallback(
    (salaryAdjustment: PayrollSalaryAdjustment) => {
      const editSalaryAdjustmentData = createEditSalaryAdjustmentData(salaryAdjustment);
      setProrateSection(createProrateSection(salaryAdjustment));
      setEditData(editSalaryAdjustmentData);
      setOpenForm(true);
    },
    []
  );

  const handleOpenSalaryAdjustment = useCallback(() => {
    setProrateSection(defaultProrateSection);
    setEditData(null);
    setOpenForm(true);
  }, [defaultProrateSection]);

  const handleCloseForm = useCallback(() => {
    setOpenForm(false);
    setEditData(null);
    setProrateSection(defaultProrateSection);
  }, [defaultProrateSection]);

  const handleDeleteSalaryAdjustment = useCallback(
    (index: number) => {
      const salaryAdjustment = row.salary_adjustments?.breakdown?.[index];
      if (salaryAdjustment?.id) {
        setConfirmDialog({ open: true, itemId: salaryAdjustment.id });
      }
    },
    [row.salary_adjustments?.breakdown]
  );

  const handleConfirmDelete = useCallback(async () => {
    if (deleteMutation && confirmDialog.itemId && currentCompanyId && payrollRunId) {
      try {
        await deleteMutation({
          companyId: currentCompanyId,
          payrollRunId: Number(payrollRunId),
          payrollLineItemId: Number(row.id),
          salaryAdjustmentId: Number(confirmDialog.itemId),
        });
      } catch (error) {
        console.error('Failed to delete salary adjustment:', error);
      }
    }
    setConfirmDialog({ open: false, itemId: 0 });
  }, [deleteMutation, confirmDialog.itemId, currentCompanyId, payrollRunId, row.id]);

  const handleRateChange = useCallback(
    (newValue: (typeof options)[0] | null) => {
      if (newValue && companyId && payrollRunId) {
        try {
          onRateChange({
            id: newValue.id,
            pay_rate: newValue.pay_rate,
            amount: newValue.amount,
            period: newValue.period,
            earning_code: newValue.earning_code,
            cost_code: newValue.cost_code,
            classification: newValue.classification,
            converted_to_frequency: 'weekly',
            calculated_rate: newValue.calculated_rate || newValue.pay_rate,
          });
        } catch (error) {
          console.error('Failed to update payrate:', error);
        }
      }
    },
    [companyId, payrollRunId, onRateChange]
  );

  const handleAddSalaryAdjustment = useCallback(
    async (params: SalaryAdjustmentMutationParams) => {
      try {
        await createSalaryAdjustment(params).unwrap();
        return true;
      } catch (error) {
        console.error('Failed to add salary adjustment:', error);
        return false;
      }
    },
    [createSalaryAdjustment]
  );

  const handleEditSalaryAdjustment = useCallback(
    async (params: EditSalaryAdjustmentMutationParams) => {
      try {
        await updateSalaryAdjustment(params).unwrap();
        return true;
      } catch (error) {
        console.error('Failed to update salary adjustment:', error);
        return false;
      }
    },
    [updateSalaryAdjustment]
  );

  return (
    <TableCell>
      <Stack direction="row" flexWrap="wrap" alignItems="center" spacing={1}>
        <Stack spacing={1}>
          <Autocomplete
            value={currentValue}
            options={options}
            getOptionLabel={(option) => option?.label || ''}
            isOptionEqualToValue={(option, value) => option?.id === value?.id}
            onChange={useCallback(
              (event: SyntheticEvent, newValue: (typeof options)[0] | null) => {
                handleRateChange(newValue);
              },
              [handleRateChange]
            )}
            renderInput={(params) => (
              <TextField
                {...params}
                size="small"
                placeholder="Select rate"
                sx={{ minWidth: 250 }}
              />
            )}
          />

          {selectedRate?.earning_code && (
            <Stack direction="row" alignItems="center" spacing={1}>
              <Typography variant="body2" color="text.secondary">
                Earning Code: {_.startCase(selectedRate?.earning_code)}
              </Typography>
            </Stack>
          )}
        </Stack>
      </Stack>

      <Collapse in={isExpanded}>
        {row.salary_adjustments?.breakdown && (
          <PayrollCellBreakdownView
            items={row.salary_adjustments.breakdown}
            onEdit={handleEditSalaryAdjustmentClick}
            onDelete={handleDeleteSalaryAdjustment}
            addButtonLabel="Salary Adjustment"
            addButtonAction={handleOpenSalaryAdjustment}
          />
        )}
      </Collapse>

      <PayrollSalaryAdjustmentForm
        open={openForm}
        onClose={handleCloseForm}
        entityId={Number(row.id)}
        editData={editData}
        prorateSection={prorateSection}
        onAdd={handleAddSalaryAdjustment}
        onEdit={handleEditSalaryAdjustment}
        classCode={classCode}
        hasProrate={hasProrate}
      />

      <ConfirmDialog
        open={confirmDialog.open}
        onClose={() => setConfirmDialog({ open: false, itemId: 0 })}
        title="Delete Salary Adjustment"
        content="Are you sure you want to delete this salary adjustment?"
        action={
          <Button variant="contained" color="error" onClick={handleConfirmDelete}>
            Delete
          </Button>
        }
      />
    </TableCell>
  );
};
