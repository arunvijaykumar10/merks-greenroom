import type {
  ApiErrorResponse,
  UpdatePersonRequest,
  UpdateBusinessRequest,
} from 'src/pages/admin/payees/types';

import _ from 'lodash';
import { z } from 'zod';
import { useSelector } from 'react-redux';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useMemo, useState, useEffect, forwardRef, useCallback, useImperativeHandle } from 'react';

import { Box, Skeleton, Typography } from '@mui/material';

import { getFormChanges } from 'src/utils/form/getFormChanges';

import { selectCurrentCompanyId } from 'src/redux/slice/selectors';
import { useUpdatePayeeMutation } from 'src/pages/admin/payees/api';

import { Form } from 'src/components/hook-form';
import { toast } from 'src/components/snackbar';
import { WorkLocationField } from 'src/components/form-fields';

import { createWorkLocationSchema } from 'src/sections/admin/payees/utils/schemas/workLocationSchema';
import { getWorkLocationDefaultValues } from 'src/sections/admin/payees/utils/defaultValues/getWorkLocationDefaultValues';

import { SectionLayout } from '../shared';
import { useWorkLocationData } from '../../hooks';

export const PayeeWorkLocationSectionForm = z.object({
  work_location: createWorkLocationSchema({ isRequired: true }),
});

export type PayeeWorkLocationSectionFormData = z.infer<typeof PayeeWorkLocationSectionForm>;

interface PayeeWorkLocationSectionProps {
  payeeId?: number;
  isRepresentativeDialog: boolean;
  principalsPayeeId?: number;
  isNavigating?: boolean;
}

export interface PayeeWorkLocationSectionRef {
  validate: () => Promise<boolean>;
  submit: (payeeId?: number) => Promise<void>;
  isEditing: () => boolean;
  reset?: () => void;
}

export const PayeeWorkLocationSection = forwardRef<
  PayeeWorkLocationSectionRef,
  PayeeWorkLocationSectionProps
>(
  (
    {
      payeeId,
      isRepresentativeDialog: _isRepresentativeDialog,
      principalsPayeeId: _principalsPayeeId,
      isNavigating,
    },
    ref
  ) => {
    const { isCreateMode, isLoading, workLocation } = useWorkLocationData(payeeId);
    const currentCompanyId = useSelector(selectCurrentCompanyId);

    const [isEditing, setIsEditing] = useState(isCreateMode);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [updatePayee] = useUpdatePayeeMutation();

    const methods = useForm<PayeeWorkLocationSectionFormData>({
      resolver: zodResolver(PayeeWorkLocationSectionForm),
      defaultValues: {
        work_location: getWorkLocationDefaultValues(),
      },
      mode: 'onChange',
    });

    const {
      formState: { defaultValues: formDefaultValues },
      handleSubmit: RHFFormSubmit,
    } = methods;

    useEffect(() => {
      if (workLocation) {
        const defaultValues = getWorkLocationDefaultValues(workLocation);
        methods.reset({ work_location: defaultValues });
      }
    }, [workLocation, methods]);

    const onSubmit = useCallback(
      async (data: PayeeWorkLocationSectionFormData, targetId?: number) => {
        const submitId = targetId || payeeId;
        if (!submitId) return;

        const changes = getFormChanges({
          defaultValues: formDefaultValues || {},
          formValues: data || {},
        });

        if (_.isEmpty(changes)) {
          setIsEditing(false);
          return;
        }

        try {
          setIsSubmitting(true);
          const payload: UpdatePersonRequest | UpdateBusinessRequest = {
            company_id: currentCompanyId || 0,
            payee_id: submitId,
            payee: {
              work_location_id: changes.work_location,
            },
          };

          await updatePayee(payload).unwrap();

          setIsEditing(false);
        } catch (error) {
          const apiError = error as ApiErrorResponse;
          const errorMessage = apiError?.data?.message || 'Failed to update work location';
          toast.error(errorMessage);
        } finally {
          setIsSubmitting(false);
        }
      },
      [payeeId, updatePayee, formDefaultValues, currentCompanyId]
    );

    const handleToggleEdit = useCallback(() => {
      setIsEditing(!isEditing);
    }, [isEditing]);

    const handleCancel = useCallback(() => {
      methods.reset();
      setIsEditing(false);
    }, [methods]);

    const hasNoWorkLocationData = useMemo(() => !workLocation?.id, [workLocation?.id]);

    useImperativeHandle(ref, () => ({
      validate: async () => await methods.trigger(),
      submit: async (targetPayeeId?: number) => {
        await RHFFormSubmit((data) => onSubmit(data, targetPayeeId))();
      },
      isEditing: () => isEditing || hasNoWorkLocationData,
      reset: () => methods.reset({ work_location: getWorkLocationDefaultValues() }),
    }));

    return (
      <Form methods={methods} onSubmit={RHFFormSubmit((data) => onSubmit(data))}>
        {isLoading || isNavigating ? (
          <SectionLayout title="" isEditing={false} payeeId={payeeId} isSubmitting={false}>
            <Box>
              <Skeleton variant="rectangular" width="100%" height={56} />
            </Box>
          </SectionLayout>
        ) : (
          <SectionLayout
            title="Work Location"
            isEditing={isEditing || hasNoWorkLocationData}
            payeeId={payeeId}
            isSubmitting={isSubmitting}
            onToggleEdit={payeeId ? handleToggleEdit : undefined}
            onSave={payeeId ? RHFFormSubmit((data) => onSubmit(data)) : undefined}
            onCancel={payeeId && !hasNoWorkLocationData ? handleCancel : undefined}
          >
            <Box>
              {isEditing || hasNoWorkLocationData ? (
                <WorkLocationField
                  name="work_location"
                  label="Work Location *"
                  placeholder="Select work location"
                />
              ) : (
                <Typography variant="body2" sx={{ mt: 1 }}>
                  {workLocation?.full_address || '-'}
                </Typography>
              )}
            </Box>
          </SectionLayout>
        )}
      </Form>
    );
  }
);

PayeeWorkLocationSection.displayName = 'PayeeWorkLocationSection';
