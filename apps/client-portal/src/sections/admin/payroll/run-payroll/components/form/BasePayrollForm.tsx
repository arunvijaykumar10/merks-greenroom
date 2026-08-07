import type { ZodType } from 'zod';
import type { ReactNode } from 'react';

import _ from 'lodash';
import { useMemo, useState, useEffect } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm, type FieldValues, type UseFormReturn } from 'react-hook-form';

import { Box, Stack, Button, Drawer, TextField, IconButton, Typography } from '@mui/material';

import { fCurrency } from 'src/utils/format-number';
import { getFormChanges } from 'src/utils/form/getFormChanges';

import { toast } from 'src/components/snackbar';
import { Form } from 'src/components/hook-form';
import { Iconify } from 'src/components/iconify';
import { ConfirmDialog } from 'src/components/custom-dialog';

import { PayrollAddPayAdjustmentButton } from '../PayrollAddPayAdjustmentButton';

interface BasePayrollFormProps<
  TFormData extends FieldValues,
  TItem extends { id: number },
  TMutationParams,
> {
  open: boolean;
  onClose: () => void;
  entityId: number;
  editingItem?: TItem | null;
  onEdit?: (params: TMutationParams & { id: number }) => Promise<boolean>;
  onBulkCreate?: (params: TMutationParams[]) => Promise<boolean>;
  classCode: string;
  title: string;
  description: string;
  addButtonLabel: string;
  schema: ZodType<TFormData>;
  defaultValues: TFormData;
  formatItemData: (data: TFormData) => TMutationParams;
  calculateTotal: (
    items: TFormData[],
    editingItem?: TItem | null,
    watchedValues?: Partial<TFormData>
  ) => number;
  renderFormFields: (methods: UseFormReturn<TFormData>) => ReactNode;
  renderItemsList?: (items: TFormData[], onDelete: (index: number) => void) => ReactNode;
  clearFormData?: () => Partial<TFormData>;
  totalColor?: 'primary.main' | 'error.main';
  totalPrefix?: string;
}

export const BasePayrollForm = <
  TFormData extends FieldValues,
  TItem extends { id: number },
  TMutationParams,
>({
  open,
  onClose,
  entityId,
  editingItem,
  onEdit,
  onBulkCreate,
  classCode,
  title,
  description,
  addButtonLabel,
  schema,
  defaultValues,
  formatItemData,
  calculateTotal,
  renderFormFields,
  renderItemsList,
  clearFormData,
  totalColor = 'primary.main',
  totalPrefix = '',
}: BasePayrollFormProps<TFormData, TItem, TMutationParams>) => {
  const [confirmDialog, setConfirmDialog] = useState({ open: false });
  const [items, setItems] = useState<TFormData[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const methods = useForm<TFormData>({
    resolver: zodResolver(schema),
    defaultValues: defaultValues as any,
    mode: 'onChange',
  });

  const { handleSubmit, watch, reset } = methods;

  useEffect(() => reset(defaultValues), [reset, defaultValues]);

  const onFormSubmit = (data: TFormData) => {
    if (editingItem) return;
    setItems((prev) => [...prev, data]);
    if (clearFormData) {
      reset({ ...defaultValues, ...clearFormData() } as TFormData);
    } else {
      reset(defaultValues as any);
    }
  };

  const handleSaveAndContinue = async () => {
    setIsSubmitting(true);
    try {
      if (editingItem && onEdit) {
        await handleSubmit(async (data: TFormData) => {
          const changes = getFormChanges({
            defaultValues,
            formValues: data,
          });

          if (!_.isEmpty(changes)) {
            const success = await onEdit({
              id: editingItem.id,
              ...formatItemData(data),
            });
            if (!success) {
              toast.error(`Failed to update ${title.toLowerCase()}`);
              return;
            }
          }
        })();
      } else if (onBulkCreate && items.length > 0) {
        const formattedItems = _.map(items, formatItemData);
        const success = await onBulkCreate(formattedItems);
        if (!success) {
          toast.error(`Failed to create ${title.toLowerCase()}s`);
          return;
        }
      }

      setItems([]);
      reset(defaultValues as any);
      onClose();
    } catch {
      toast.error('An unexpected error occurred');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCloseDrawer = () => {
    const formValues = watch();
    const hasChanges = getFormChanges({
      defaultValues,
      formValues,
    });

    if (!_.isEmpty(hasChanges) || items.length > 0) {
      setConfirmDialog({ open: true });
    } else {
      reset(defaultValues as any);
      setItems([]);
      onClose();
    }
  };

  const handleDeleteItem = (index: number) => {
    setItems((prev) => _.filter(prev, (item, i) => i !== index));
  };

  const totalAmount = useMemo(
    () => calculateTotal(items, editingItem, watch()),
    [items, editingItem, calculateTotal, watch]
  );

  const getButtonText = () => {
    if (isSubmitting) return 'Saving...';
    if (editingItem) return 'Update';
    return 'Save & Continue';
  };

  return (
    <Drawer
      anchor="right"
      open={open}
      onClose={handleCloseDrawer}
      slotProps={{
        paper: {
          sx: { width: 550, display: 'flex', flexDirection: 'column' },
        },
      }}
    >
      <Box sx={{ p: 3, flex: 1, display: 'flex', flexDirection: 'column' }}>
        <Stack direction="row" justifyContent="space-between" alignItems="center" mb={2}>
          <Typography variant="h5">{editingItem ? `Edit ${title}` : `Add ${title}`}</Typography>
          <IconButton onClick={handleCloseDrawer}>
            <Iconify icon="eva:close-fill" width={26} height={26} />
          </IconButton>
        </Stack>

        <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
          {description}
        </Typography>

        <Box sx={{ flex: 1 }}>
          <Form methods={methods} onSubmit={handleSubmit(onFormSubmit)}>
            <Stack spacing={2}>
              {renderFormFields(methods)}

              <TextField
                name="class_code"
                label="Class Code"
                value={classCode}
                fullWidth
                disabled
              />

              {!editingItem && (
                <Stack alignItems="center">
                  <PayrollAddPayAdjustmentButton type="submit" label={addButtonLabel} />
                </Stack>
              )}
            </Stack>
          </Form>

          {items.length > 0 && renderItemsList && (
            <Box sx={{ mt: 3 }}>
              <Typography variant="h6" sx={{ mb: 2 }}>
                Added {title}s
              </Typography>
              {renderItemsList(items, handleDeleteItem)}
            </Box>
          )}
        </Box>

        <Box sx={{ mt: 2, pt: 2, borderTop: '1px solid', borderColor: 'divider' }}>
          <Stack direction="row" justifyContent="space-between" alignItems="center" mb={2}>
            <Typography variant="h6">Total Amount</Typography>
            <Typography variant="h6" color={totalColor}>
              {totalPrefix}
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
              {getButtonText()}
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
              reset(defaultValues as any);
              setItems([]);
              setConfirmDialog({ open: false });
              onClose();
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
