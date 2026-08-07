import type { z } from 'zod';
import type {
  CreatePayeeChildTrustConfigsRequest,
  UpdatePayeeChildTrustConfigsRequest,
} from 'src/pages/admin/payees/types';

import _ from 'lodash';
import dayjs from 'dayjs';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useState, useEffect, forwardRef, useCallback, useImperativeHandle } from 'react';

import { Box, Stack, Skeleton, Typography } from '@mui/material';

import { getFormChanges } from 'src/utils/form/getFormChanges';
import { getApiErrorMessage } from 'src/utils/getApiErrorMessage';

import {
  useCreatePayeeChildTrustConfigsMutation,
  useUpdatePayeeChildTrustConfigsMutation,
  useDeletePayeeChildTrustConfigsMutation,
} from 'src/pages/admin/payees/api';

import { toast } from 'src/components/snackbar';
import { Form, RHFSwitch } from 'src/components/hook-form';
import { PercentageField } from 'src/components/form-fields';

import { createChildTrustSchema } from 'src/sections/admin/payees/utils/schemas/childTrustSchema';
import { getChildTrustDefaultValues } from 'src/sections/admin/payees/utils/defaultValues/getChildTrustDefaultValues';

import { SectionLayout } from '../shared';
import { usePayeeData, useChildTrustData } from '../../hooks';

export const PayeeChildTrustSectionForm = createChildTrustSchema();

export type PayeeChildTrustSectionFormData = z.infer<typeof PayeeChildTrustSectionForm>;

interface PayeeChildTrustSectionProps {
  payeeId?: number;
  isRepresentativeDialog: boolean;
  principalsPayeeId?: number;
  formDob?: string | null;
  isNavigating?: boolean;
}

export interface PayeeChildTrustSectionRef {
  validate: () => Promise<boolean>;
  submit: (payeeId?: number) => Promise<void>;
  isEditing: () => boolean;
  reset?: () => void;
}

// Child Trust Form Fields Component
const ChildTrustFormFields = ({
  isEditing,
  childTrust,
  methods,
}: {
  isEditing: boolean;
  childTrust: any;
  methods: any;
}) => (
  <Stack spacing={2}>
    <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
      <Typography variant="body2" color="text.secondary" sx={{ minWidth: 140 }}>
        Has Child Trust
      </Typography>
      {isEditing ? (
        <RHFSwitch name="has_child_trust" label="" />
      ) : (
        <Typography variant="body1">{childTrust ? 'Yes' : 'No'}</Typography>
      )}
    </Box>
    {(isEditing ? methods.watch('has_child_trust') === true : childTrust) && (
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
        <Typography variant="body2" color="text.secondary" sx={{ minWidth: 140 }}>
          Trust Percentage
        </Typography>
        {isEditing ? (
          <Box sx={{ minWidth: 200 }}>
            <PercentageField name="trust_percentage" label="" />
          </Box>
        ) : (
          <Typography variant="body1">{childTrust?.trust_percentage}%</Typography>
        )}
      </Box>
    )}
  </Stack>
);

// Child Trust Content Component
const ChildTrustContent = ({
  isLoading,
  isNavigating,
  isEditing,
  childTrust,
  methods,
  payeeId,
  isSubmitting,
  handleToggleEdit,
  onSubmit,
  handleCancel,
  RHFFormSubmit,
}: {
  isLoading: boolean;
  isNavigating?: boolean;
  isEditing: boolean;
  childTrust: any;
  methods: any;
  payeeId?: number;
  isSubmitting: boolean;
  handleToggleEdit: () => void;
  onSubmit: (data: any) => void;
  handleCancel: () => void;
  RHFFormSubmit: any;
}) => {
  if (isLoading || isNavigating) {
    return (
      <SectionLayout title="">
        <Stack spacing={2}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
            <Skeleton variant="text" width={140} height={24} />
            <Skeleton variant="rectangular" width={60} height={32} sx={{ borderRadius: 2 }} />
          </Box>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
            <Skeleton variant="text" width={140} height={24} />
            <Skeleton variant="rectangular" width={200} height={56} />
          </Box>
        </Stack>
      </SectionLayout>
    );
  }

  return (
    <SectionLayout
      title="Child Trust Configuration"
      isEditing={isEditing}
      payeeId={payeeId}
      isSubmitting={isSubmitting}
      onToggleEdit={payeeId ? handleToggleEdit : undefined}
      onSave={payeeId ? RHFFormSubmit((data: any) => onSubmit(data)) : undefined}
      onCancel={payeeId ? handleCancel : undefined}
    >
      <ChildTrustFormFields isEditing={isEditing} childTrust={childTrust} methods={methods} />
    </SectionLayout>
  );
};

export const PayeeChildTrustSection = forwardRef<
  PayeeChildTrustSectionRef,
  PayeeChildTrustSectionProps
>(
  (
    {
      payeeId,
      isRepresentativeDialog: _isRepresentativeDialog,
      principalsPayeeId: _principalsPayeeId,
      formDob,
      isNavigating,
    },
    ref
  ) => {
    const { currentCompanyId } = usePayeeData(payeeId);
    const { isLoading, isCreateMode, childTrust, isChild, isEmployee } = useChildTrustData(
      payeeId,
      formDob
    );

    const [isEditing, setIsEditing] = useState(isCreateMode);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [createChildTrust] = useCreatePayeeChildTrustConfigsMutation();
    const [updateChildTrust] = useUpdatePayeeChildTrustConfigsMutation();
    const [deleteChildTrust] = useDeletePayeeChildTrustConfigsMutation();

    const methods = useForm<PayeeChildTrustSectionFormData>({
      resolver: zodResolver(PayeeChildTrustSectionForm),
      defaultValues: {
        has_child_trust: false,
        trust_percentage: '',
        trust_name: '',
        beneficiary_name: '',
      },
      mode: 'onChange',
    });

    const {
      formState: { defaultValues: formDefaultValues },
      handleSubmit: RHFFormSubmit,
    } = methods;

    useEffect(() => {
      if (childTrust) {
        const defaultValues = getChildTrustDefaultValues({ childTrust });
        methods.reset(
          defaultValues || {
            has_child_trust: false,
            trust_percentage: '',
            trust_name: '',
            beneficiary_name: '',
          }
        );
      }
    }, [childTrust, methods]);

    const handleDeleteChildTrust = useCallback(
      async (submitId: number) => {
        if (formDefaultValues?.has_child_trust && childTrust?.id) {
          await deleteChildTrust({
            company_id: currentCompanyId,
            payee_id: submitId,
            child_trust_id: childTrust.id,
          });
        }
      },
      [formDefaultValues?.has_child_trust, childTrust?.id, deleteChildTrust, currentCompanyId]
    );

    const handleCreateOrUpdateChildTrust = useCallback(
      async (
        submitId: number,
        configData: UpdatePayeeChildTrustConfigsRequest['payee_child_trust_config']
      ) => {
        if (childTrust?.id) {
          const payload: UpdatePayeeChildTrustConfigsRequest = {
            company_id: currentCompanyId,
            payee_id: submitId,
            child_trust_id: childTrust.id,
            payee_child_trust_config: configData,
          };
          await updateChildTrust(payload).unwrap();
        } else {
          const payload: CreatePayeeChildTrustConfigsRequest = {
            company_id: currentCompanyId,
            payee_id: submitId,
            payee_child_trust_config: configData,
          };
          await createChildTrust(payload).unwrap();
        }
      },
      [childTrust?.id, currentCompanyId, updateChildTrust, createChildTrust]
    );

    const onSubmit = useCallback(
      async (data: PayeeChildTrustSectionFormData, targetId?: number) => {
        const submitId = targetId || payeeId;
        if (!submitId || !currentCompanyId) return;

        const changes = getFormChanges({
          defaultValues: formDefaultValues || {},
          formValues: data || {},
        });

        if (_.isEmpty(changes)) {
          setIsEditing(false);
          return;
        }

        if (!data.has_child_trust) {
          await handleDeleteChildTrust(submitId);
          setIsEditing(false);
          return;
        }

        const trustPercentage = _.toNumber(changes.trust_percentage || data.trust_percentage);
        if (!trustPercentage || trustPercentage <= 0) {
          toast.error('Trust percentage must be greater than 0');
          return;
        }

        const configData: UpdatePayeeChildTrustConfigsRequest['payee_child_trust_config'] =
          _.omitBy(
            {
              trust_name: changes.trust_name || '',
              beneficiary_name: changes.beneficiary_name || '',
              trust_percentage: trustPercentage,
              effective_date: dayjs().format('YYYY-MM-DD'),
            },
            _.isUndefined
          );

        try {
          setIsSubmitting(true);
          await handleCreateOrUpdateChildTrust(submitId, configData);
          setIsEditing(false);
        } catch (error) {
          toast.error(getApiErrorMessage(error));
        } finally {
          setIsSubmitting(false);
        }
      },
      [
        payeeId,
        currentCompanyId,
        formDefaultValues,
        handleDeleteChildTrust,
        handleCreateOrUpdateChildTrust,
      ]
    );

    const handleToggleEdit = useCallback(() => {
      setIsEditing(!isEditing);
    }, [isEditing]);

    const handleCancel = useCallback(() => {
      methods.reset();
      setIsEditing(false);
    }, [methods]);

    useImperativeHandle(ref, () => ({
      validate: async () => await methods.trigger(),
      submit: async (targetPayeeId?: number) => {
        await RHFFormSubmit((data) => onSubmit(data, targetPayeeId))();
      },
      isEditing: () => isEditing,
      reset: () =>
        methods.reset({
          has_child_trust: false,
          trust_percentage: '',
          trust_name: '',
          beneficiary_name: '',
        }),
    }));

    if (!isChild || (!isEmployee && payeeId)) {
      return null;
    }

    return (
      <Form methods={methods} onSubmit={RHFFormSubmit((data) => onSubmit(data))}>
        <ChildTrustContent
          isLoading={isLoading}
          isNavigating={isNavigating}
          isEditing={isEditing}
          childTrust={childTrust}
          methods={methods}
          payeeId={payeeId}
          isSubmitting={isSubmitting}
          handleToggleEdit={handleToggleEdit}
          onSubmit={onSubmit}
          handleCancel={handleCancel}
          RHFFormSubmit={RHFFormSubmit}
        />
      </Form>
    );
  }
);

PayeeChildTrustSection.displayName = 'PayeeChildTrustSection';
