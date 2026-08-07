import type {
  ApiErrorResponse,
  UpdatePersonRequest,
  UpdateBusinessRequest,
} from 'src/pages/admin/payees/types';

import _ from 'lodash';
import { z } from 'zod';
import { useForm } from 'react-hook-form';
import { useSelector } from 'react-redux';
import { zodResolver } from '@hookform/resolvers/zod';
import { useMemo, useState, useEffect, forwardRef, useCallback, useImperativeHandle } from 'react';

import { Box, Stack, Skeleton, Typography } from '@mui/material';

import { fDate } from 'src/utils/format-time';
import { getFormChanges } from 'src/utils/form/getFormChanges';

import { selectCurrentCompanyId } from 'src/redux/slice/selectors';
import { useUpdatePayeeMutation } from 'src/pages/admin/payees/api';

import { Form } from 'src/components/hook-form';
import { toast } from 'src/components/snackbar';
import { JobEndDateField, JobStartDateField } from 'src/components/form-fields';

import { createJobDatesSchema } from 'src/sections/admin/payees/utils/schemas/jobDatesSchema';
import { getJobDatesDefaultValues } from 'src/sections/admin/payees/utils/defaultValues/getJobDatesDefaultValues';

import { SectionLayout } from '../shared';
import { useJobDatesData } from '../../hooks';

export const PayeeJobDatesSectionForm = z.object({
  job_dates: createJobDatesSchema(),
});

export type PayeeJobDatesSectionFormData = z.infer<typeof PayeeJobDatesSectionForm>;

interface PayeeJobDatesSectionProps {
  payeeId?: number;
  isRepresentativeDialog: boolean;
  principalsPayeeId?: number;
  isNavigating?: boolean;
}

export interface PayeeJobDatesSectionRef {
  validate: () => Promise<boolean>;
  submit: (payeeId?: number) => Promise<void>;
  isEditing: () => boolean;
  reset?: () => void;
}

export const PayeeJobDatesSection = forwardRef<PayeeJobDatesSectionRef, PayeeJobDatesSectionProps>(
  (
    {
      payeeId,
      isRepresentativeDialog: _isRepresentativeDialog,
      principalsPayeeId: _principalsPayeeId,
      isNavigating,
    },
    ref
  ) => {
    const { isCreateMode, isLoading, payee } = useJobDatesData(payeeId);
    const currentCompanyId = useSelector(selectCurrentCompanyId);

    const [isEditing, setIsEditing] = useState(isCreateMode);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [updatePayee] = useUpdatePayeeMutation();

    const methods = useForm<PayeeJobDatesSectionFormData>({
      resolver: zodResolver(PayeeJobDatesSectionForm),
      defaultValues: {
        job_dates: getJobDatesDefaultValues(),
      },
      mode: 'onChange',
    });

    const {
      formState: { defaultValues: formDefaultValues },
      handleSubmit: RHFFormSubmit,
    } = methods;

    useEffect(() => {
      if (payee) {
        const { job_start_date, job_end_date } = payee;
        const defaultValues = getJobDatesDefaultValues({ job_start_date, job_end_date });
        methods.reset({ job_dates: defaultValues });
      }
    }, [payee, methods]);

    const onSubmit = useCallback(
      async (data: PayeeJobDatesSectionFormData, targetId?: number) => {
        const submitId = targetId || payeeId;
        if (!submitId) return;

        const changes = getFormChanges({
          defaultValues: formDefaultValues?.job_dates || {},
          formValues: data.job_dates,
        });

        const jobDatesParams = _.omitBy(
          {
            job_start_date: changes.job_start_date,
            job_end_date: changes.job_end_date,
          },
          _.isUndefined
        );

        if (_.isEmpty(changes)) {
          setIsEditing(false);
          return;
        }

        try {
          setIsSubmitting(true);
          const payload: UpdatePersonRequest | UpdateBusinessRequest = {
            company_id: currentCompanyId || 0,
            payee_id: submitId,
            payee: jobDatesParams,
          };

          if (!_.isEmpty(jobDatesParams)) {
            await updatePayee(payload).unwrap();
          }

          setIsEditing(false);
        } catch (error) {
          const apiError = error as ApiErrorResponse;
          const errorMessage = apiError?.data?.message || 'Failed to update job dates';
          toast.error(errorMessage);
        } finally {
          setIsSubmitting(false);
        }
      },
      [payeeId, formDefaultValues?.job_dates, updatePayee, currentCompanyId]
    );

    const handleToggleEdit = useCallback(() => {
      setIsEditing(!isEditing);
    }, [isEditing]);

    const handleCancel = useCallback(() => {
      if (payee) {
        const { job_start_date, job_end_date } = payee;
        const defaultValues = getJobDatesDefaultValues({ job_start_date, job_end_date });
        methods.reset({ job_dates: defaultValues });
      }
      setIsEditing(false);
    }, [payee, methods]);

    const hasNoJobDatesData = useMemo(
      () => !payee?.job_start_date && !payee?.job_end_date,
      [payee?.job_start_date, payee?.job_end_date]
    );

    useImperativeHandle(ref, () => ({
      validate: async () => await methods.trigger(),
      submit: async (targetPayeeId?: number) => {
        await RHFFormSubmit((data) => onSubmit(data, targetPayeeId))();
      },
      isEditing: () => isEditing || hasNoJobDatesData,
      reset: () => methods.reset({ job_dates: getJobDatesDefaultValues() }),
    }));

    const renderContent = () => {
      if (isEditing || hasNoJobDatesData) {
        return (
          <Stack spacing={2} direction={{ xs: 'column', md: 'row' }}>
            <JobStartDateField name="job_dates.job_start_date" label="Job Start Date *" />
            <JobEndDateField
              name="job_dates.job_end_date"
              label="Job End Date"
              startDateFieldName="job_dates.job_start_date"
            />
          </Stack>
        );
      }

      return (
        <Stack spacing={2} direction={{ xs: 'column', md: 'row' }}>
          <Box sx={{ flex: 1 }}>
            <Typography variant="body2" color="text.secondary">
              Start Date
            </Typography>
            <Typography variant="body1">
              {payee?.job_start_date ? fDate(payee.job_start_date) : '-'}
            </Typography>
          </Box>

          <Box sx={{ flex: 1 }}>
            <Typography variant="body2" color="text.secondary">
              End Date
            </Typography>
            <Typography variant="body1">
              {payee?.job_end_date ? fDate(payee.job_end_date) : '-'}
            </Typography>
          </Box>
        </Stack>
      );
    };

    return (
      <Form methods={methods} onSubmit={RHFFormSubmit((data) => onSubmit(data))}>
        {isLoading || isNavigating ? (
          <SectionLayout title="">
            <Stack spacing={2} direction={{ xs: 'column', md: 'row' }}>
              <Skeleton variant="rectangular" width="100%" height={56} />
              <Skeleton variant="rectangular" width="100%" height={56} />
            </Stack>
          </SectionLayout>
        ) : (
          <SectionLayout
            title="Job Dates"
            isEditing={isEditing || hasNoJobDatesData}
            payeeId={payeeId}
            isSubmitting={isSubmitting}
            onToggleEdit={payeeId ? handleToggleEdit : undefined}
            onSave={payeeId ? RHFFormSubmit((data) => onSubmit(data)) : undefined}
            onCancel={payeeId && !hasNoJobDatesData ? handleCancel : undefined}
          >
            <Stack spacing={2}>{renderContent()}</Stack>
          </SectionLayout>
        )}
      </Form>
    );
  }
);

PayeeJobDatesSection.displayName = 'PayeeJobDatesSection';
