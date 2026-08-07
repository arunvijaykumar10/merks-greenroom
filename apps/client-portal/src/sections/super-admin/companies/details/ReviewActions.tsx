import { z } from 'zod';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';

import { LoadingButton } from '@mui/lab';
import { Box, Card, Stack, Typography, CardContent } from '@mui/material';

import { Iconify } from 'src/components/iconify';
import { Form, RHFTextField } from 'src/components/hook-form';

import { useReviewDetails } from './useReviewDetails';

const schema = z.object({
  notes: z.string().optional(),
});

type ReviewActionsProps = {
  onApprove?: (notes: string) => void;
  onReject?: (notes: string) => void;
  isSubmitting: boolean;
};

export const ReviewActions = ({ onApprove, onReject, isSubmitting }: ReviewActionsProps) => {
  const {
    handleApprove: defaultHandleApprove,
    handleReject: defaultHandleReject,
    reviewedBy,
  } = useReviewDetails();
  const handleApprove = onApprove || defaultHandleApprove;
  const handleReject = onReject || defaultHandleReject;

  const formMethods = useForm({
    resolver: zodResolver(schema),
    defaultValues: { notes: '' },
  });

  const notesValue = formMethods.watch('notes');

  if (notesValue?.trim() && formMethods.formState.errors.notes) {
    formMethods.clearErrors('notes');
  }

  const handleSubmitReview = (action: 'approve' | 'reject') => {
    const notes = formMethods.getValues('notes') || '';

    if (action === 'reject' && !notes.trim()) {
      formMethods.setError('notes', { message: 'Notes are required for request changes' });
      return;
    }

    if (action === 'approve') {
      handleApprove(notes);
    } else {
      handleReject(notes);
    }
  };

  return (
    <Form methods={formMethods}>
      <Card variant="outlined">
        <CardContent sx={{ p: 3 }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, mb: 2 }}>
            <Iconify icon="solar:list-bold" width={20} color="text.secondary" />
            <Typography variant="subtitle1" sx={{ fontWeight: 600 }}>
              Review Decision
            </Typography>
          </Box>

          {reviewedBy && (
            <Stack
              sx={{
                mb: 2,
                p: 1.5,
                borderRadius: 1,
                border: '1px solid',
                borderColor: 'grey.200',
              }}
            >
              <Typography variant="body2" color="text.secondary">
                Currently being reviewed by: <strong>{reviewedBy}</strong>
              </Typography>
            </Stack>
          )}

          <RHFTextField
            name="notes"
            label="Review Notes"
            multiline
            minRows={3}
            placeholder="Add your review comments..."
            fullWidth
            sx={{ mb: 2 }}
          />

          <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mb: 2 }}>
            ⚠️ Notes are required when changes are requested for a company
          </Typography>

          <Box display="flex" gap={1.5} justifyContent="flex-end">
            <LoadingButton
              variant="outlined"
              sx={{ color: 'grey.600', borderColor: 'grey.300' }}
              startIcon={<Iconify icon="solar:close-circle-bold" width={16} />}
              onClick={() => handleSubmitReview('reject')}
              loading={isSubmitting}
            >
              Request Changes
            </LoadingButton>

            <LoadingButton
              variant="contained"
              color="success"
              startIcon={<Iconify icon="solar:check-circle-bold" width={16} />}
              onClick={() => handleSubmitReview('approve')}
              loading={isSubmitting}
            >
              Approve
            </LoadingButton>
          </Box>
        </CardContent>
      </Card>
    </Form>
  );
};
