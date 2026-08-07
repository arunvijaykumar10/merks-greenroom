import type {
  PayrollReimbursement,
  PayrollReimbursementMutationParams,
} from 'src/pages/admin/payroll/types';

import _ from 'lodash';
import { useForm } from 'react-hook-form';
import { useMemo, useState, useEffect } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';

import { Box, Stack, Drawer, Button, TextField, Typography, IconButton } from '@mui/material';

import { fCurrency } from 'src/utils/format-number';
import { getFormChanges } from 'src/utils/form/getFormChanges';

import { toast } from 'src/components/snackbar';
import { Iconify } from 'src/components/iconify';
import { ConfirmDialog } from 'src/components/custom-dialog';
import { Form, RHFTextField } from 'src/components/hook-form';
import { AmountField, CostCodeField } from 'src/components/form-fields';
import { DropZoneUploadField } from 'src/components/form-fields/DropZoneUploadField';

import { useAuthContext } from 'src/auth/hooks';

import { PayrollAddPayAdjustmentButton } from '../../PayrollAddPayAdjustmentButton';
import { createPayrollReimbursementSchema, type PayrollReimbursementFormSchema } from './schema';

interface PayrollReimbursementFormProps {
  open: boolean;
  onClose: () => void;
  entityId: number;
  editingItem?: PayrollReimbursement | null;
  onEdit?: (params: PayrollReimbursementMutationParams & { id: number }) => Promise<boolean>;
  onBulkCreate?: (params: PayrollReimbursementMutationParams[]) => Promise<boolean>;
  classCode: string;
}

export const PayrollReimbursementForm = ({
  open,
  onClose,
  entityId,
  editingItem,
  onEdit,
  onBulkCreate,
  classCode,
}: PayrollReimbursementFormProps) => {
  const [confirmDialog, setConfirmDialog] = useState({ open: false });
  const [items, setItems] = useState<PayrollReimbursementFormSchema[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const { currentCompany } = useAuthContext();

  const hasClassCodes = useMemo(() => currentCompany?.has_class_codes || false, [currentCompany]);
  const reimbursementSchema = useMemo(() => createPayrollReimbursementSchema(), []);

  const defaultValues = useMemo(
    () => ({
      reimbursement_type: editingItem?.name || '',
      amount: Number(editingItem?.amount) || 0,
      description: editingItem?.description || '',
      receipt: editingItem?.document_url ? editingItem.document_url : undefined,
      cost_code: editingItem?.cost_code || '',
    }),
    [editingItem]
  );

  const methods = useForm<PayrollReimbursementFormSchema>({
    resolver: zodResolver(reimbursementSchema),
    defaultValues,
    mode: 'onChange',
  });

  const { handleSubmit, watch, reset } = methods;

  useEffect(() => reset(defaultValues), [reset, defaultValues]);

  const resetForm = () => {
    reset();
    setItems([]);
    onClose();
  };

  const clearFormData = () => {
    reset({
      reimbursement_type: '',
      amount: 0,
      description: '',
      receipt: undefined,
      cost_code: '',
    });
  };

  const formatReimbursementData = (data: PayrollReimbursementFormSchema) => ({
    reimbursement_type: data.reimbursement_type,
    amount: data.amount,
    description: data.description,
    document: data.receipt || undefined,
    cost_code: data.cost_code,
    class_code: classCode,
  });

  const onFormSubmit = async (data: PayrollReimbursementFormSchema) => {
    if (editingItem) return;
    setItems((prev) => [...prev, data]);
    clearFormData();
  };

  const getChanges = (formValues: PayrollReimbursementFormSchema) =>
    getFormChanges({
      defaultValues: methods.formState.defaultValues || defaultValues,
      formValues,
    });

  const showError = (message: string) => toast.error(message);

  const handleSaveAndContinue = async () => {
    setIsSubmitting(true);
    try {
      if (editingItem && onEdit) {
        await handleSubmit(async (data: PayrollReimbursementFormSchema) => {
          const changes = getChanges(data);
          if (!_.isEmpty(changes)) {
            const success = await onEdit({
              id: editingItem.id,
              ...formatReimbursementData(data),
              ...(changes.receipt && { document: data.receipt || undefined }),
            });
            if (!success) {
              showError('Failed to update reimbursement');
              return;
            }
          }
        })();
      } else if (onBulkCreate && items.length > 0) {
        const formattedItems = items.map(formatReimbursementData);
        const success = await onBulkCreate(formattedItems);
        if (!success) {
          showError('Failed to create reimbursements');
          return;
        }
      }
      resetForm();
    } catch {
      showError('An unexpected error occurred');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCloseDrawer = () => {
    const formValues = watch();
    const hasChanges = getChanges(formValues);
    if (!_.isEmpty(hasChanges) || items.length > 0) {
      setConfirmDialog({ open: true });
    } else {
      resetForm();
    }
  };

  const handleDeleteItem = (index: number) => {
    setItems((prev) => _.filter(prev, (item, i) => i !== index));
  };

  const watchedAmount = watch('amount');
  const totalAmount = useMemo(() => {
    if (editingItem) {
      return Number(watchedAmount) || 0;
    }
    return _.sumBy(items, (reimbursementItem) => reimbursementItem.amount);
  }, [items, editingItem, watchedAmount]);
  const actionText = editingItem ? 'Update' : 'Save & Continue';
  const buttonText = isSubmitting ? 'Saving...' : actionText;
  return (
    <Drawer
      anchor="right"
      open={open}
      onClose={handleCloseDrawer}
      slotProps={{ paper: { sx: { width: 550, display: 'flex', flexDirection: 'column' } } }}
    >
      <Box sx={{ p: 2, flex: 1, display: 'flex', flexDirection: 'column' }}>
        <Stack direction="row" justifyContent="space-between" alignItems="flex-start" mb={2}>
          <Stack spacing={0.5}>
            <Typography variant="h5">
              {editingItem ? 'Edit Reimbursement' : 'Add Reimbursement'}
            </Typography>

            <Typography variant="body2" color="text.secondary">
              Add expense reimbursements for travel, meals, equipment, or other business expenses
            </Typography>
          </Stack>

          <IconButton onClick={handleCloseDrawer} sx={{ mt: 0.5 }}>
            <Iconify icon="eva:close-fill" width={26} height={26} />
          </IconButton>
        </Stack>

        <Box sx={{ flex: 1 }}>
          <Form methods={methods} onSubmit={handleSubmit(onFormSubmit)}>
            <Stack spacing={2}>
              <RHFTextField
                name="reimbursement_type"
                label="Reimbursement Type"
                placeholder="Enter reimbursement type"
                fullWidth
                disabled={!!editingItem}
              />

              <Stack direction="row" spacing={2}>
                {hasClassCodes && (
                  <CostCodeField name="cost_code" label="Cost Code" size="medium" fullWidth />
                )}
                <TextField
                  name="class_code"
                  label="Class Code"
                  value={classCode}
                  fullWidth
                  disabled
                />
              </Stack>

              <AmountField name="amount" label="Amount" fullWidth />

              <RHFTextField
                name="description"
                label="Description"
                placeholder="Optional description"
                fullWidth
                multiline
                rows={2}
              />

              <Stack direction="column" spacing={2}>
                <Typography variant="subtitle1">Add Receipt</Typography>
                <DropZoneUploadField
                  name="receipt"
                  label="Upload Receipt"
                  accept=".jpg,.png,.pdf,.doc,.docx,.heic,.heif,.webp"
                  maxSize={10}
                />
              </Stack>

              {!editingItem && (
                <Stack alignItems="center">
                  <PayrollAddPayAdjustmentButton type="submit" label="Add Reimbursement" />
                </Stack>
              )}
            </Stack>
          </Form>

          {items.length > 0 && (
            <Box sx={{ mt: 1 }}>
              <Typography variant="h6">Added Reimbursements</Typography>
              <Stack spacing={1}>
                {_.map(items, (reimbursementItem, index) => (
                  <Stack
                    key={`${reimbursementItem.reimbursement_type}-${index}`}
                    direction="row"
                    justifyContent="space-between"
                    alignItems="center"
                  >
                    <Box>
                      <Typography variant="body2">
                        {reimbursementItem.reimbursement_type}
                      </Typography>
                    </Box>
                    <Stack direction="row" alignItems="center" spacing={1}>
                      <Typography variant="body2" fontWeight="medium">
                        {fCurrency(reimbursementItem.amount)}
                      </Typography>
                      <IconButton
                        onClick={() => handleDeleteItem(index)}
                        sx={{ color: 'error.main' }}
                      >
                        <Iconify icon="solar:trash-bin-trash-bold" width={20} height={20} />
                      </IconButton>
                    </Stack>
                  </Stack>
                ))}
              </Stack>
            </Box>
          )}
        </Box>

        <Box sx={{ mt: 1, borderTop: '1px solid', borderColor: 'divider' }}>
          <Stack direction="row" justifyContent="space-between" alignItems="center" mb={2}>
            <Typography variant="h6">Total Amount</Typography>
            <Typography variant="h6" color="primary.main">
              {fCurrency(totalAmount)}
            </Typography>
          </Stack>

          <Stack direction="row" spacing={2}>
            <Button
              variant="contained"
              onClick={handleSaveAndContinue}
              disabled={isSubmitting || (items.length === 0 && !editingItem)}
              fullWidth
            >
              {buttonText}
            </Button>
          </Stack>
        </Box>
      </Box>

      <ConfirmDialog
        open={confirmDialog.open}
        title="Discard changes?"
        content="You have unsaved changes. Are you sure you want to discard them?"
        action={
          <Button
            variant="contained"
            color="error"
            onClick={() => {
              resetForm();
              setConfirmDialog({ open: false });
            }}
          >
            Discard
          </Button>
        }
        onClose={() => setConfirmDialog({ open: false })}
      />
    </Drawer>
  );
};
