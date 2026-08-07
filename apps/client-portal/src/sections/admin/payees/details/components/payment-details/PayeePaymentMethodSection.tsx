import type {
  ApiErrorResponse,
  CreatePayeePaymentConfig,
  UpdatePayeePaymentConfig,
} from 'src/pages/admin/payees/types';

import _ from 'lodash';
import { z } from 'zod';
import { useForm } from 'react-hook-form';
import { useSelector } from 'react-redux';
import { zodResolver } from '@hookform/resolvers/zod';
import { useMemo, useState, useEffect, forwardRef, useCallback, useImperativeHandle } from 'react';

import { getFormChanges } from 'src/utils/form/getFormChanges';

import { selectCurrentCompanyId } from 'src/redux/slice/selectors';
import {
  useCreatePayeePaymentConfigMutation,
  useUpdatePayeePaymentConfigMutation,
} from 'src/pages/admin/payees/api';

import { toast } from 'src/components/snackbar';
import { Form } from 'src/components/hook-form';

import { createPaymentMethodSchema } from 'src/sections/admin/payees/utils/schemas/paymentSchema';
import { getPaymentMethodDefaultValues } from 'src/sections/admin/payees/utils/defaultValues/getPaymentDefaultValues';

import { usePaymentMethodData } from '../../hooks';
import { SectionLayout, LoadingSkeleton, PaymentMethodLayout } from '../shared';

export const PayeePaymentMethodSectionForm = z.object({
  payee_payment_config: createPaymentMethodSchema(),
});

export type PayeePaymentMethodSectionFormData = z.infer<typeof PayeePaymentMethodSectionForm>;

interface PayeePaymentSectionProps {
  payeeId?: number;
  isNavigating?: boolean;
}

export const PayeePaymentSection = forwardRef<
  {
    validate: () => Promise<boolean>;
    submit: (payeeId?: number) => Promise<void>;
    isEditing: () => boolean;
  },
  PayeePaymentSectionProps
>(({ payeeId, isNavigating = false }, ref) => {
  const currentCompanyId = useSelector(selectCurrentCompanyId);
  const { isLoading, paymentConfig } = usePaymentMethodData(payeeId);

  const [isEditing, setIsEditing] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [createPaymentConfig] = useCreatePayeePaymentConfigMutation();
  const [updatePaymentConfig] = useUpdatePayeePaymentConfigMutation();

  const methods = useForm<PayeePaymentMethodSectionFormData>({
    resolver: zodResolver(PayeePaymentMethodSectionForm),
    defaultValues: {
      payee_payment_config: getPaymentMethodDefaultValues(),
    },
    mode: 'onChange',
    reValidateMode: 'onChange',
  });

  const {
    formState: { defaultValues: formDefaultValues },
    handleSubmit: RHFFormSubmit,
  } = methods;
  const accountNumber = methods.watch('payee_payment_config.accountNumber');

  const confirmAccountNumber = methods.watch('payee_payment_config.confirmAccountNumber');

  useEffect(() => {
    if (confirmAccountNumber) {
      methods.trigger('payee_payment_config.confirmAccountNumber');
    }
  }, [accountNumber, confirmAccountNumber, methods]);

  useEffect(() => {
    if (paymentConfig) {
      const defaultValues = getPaymentMethodDefaultValues({ paymentConfig });
      methods.reset({ payee_payment_config: defaultValues });
    }
  }, [paymentConfig, methods]);

  const onSubmit = useCallback(
    async (data: PayeePaymentMethodSectionFormData) => {
      if (!payeeId) return;

      const changes = getFormChanges({
        defaultValues: formDefaultValues?.payee_payment_config || {},
        formValues: data.payee_payment_config,
      });

      if (_.isEmpty(changes) && paymentConfig?.id) {
        setIsEditing(false);
        return;
      }

      const paymentMethod = changes.method || data.payee_payment_config.method;

      const configData =
        paymentMethod === 'direct_deposit'
          ? _.omitBy(
              {
                payment_method: 'direct_deposit',
                bank_name: changes.bankName || data.payee_payment_config.bankName,
                routing_number: changes.routingNumber || data.payee_payment_config.routingNumber,
                bank_account_number:
                  changes.accountNumber || data.payee_payment_config.accountNumber,
                account_holder_name:
                  changes.accountHolderName || data.payee_payment_config.accountHolderName,
                account_type: changes.accountType || data.payee_payment_config.accountType,
              },
              _.isUndefined
            )
          : _.omitBy(
              {
                payment_method: 'check',
                mailing_address: _.omitBy(
                  {
                    address_type: 'mailing',
                    address_line_1:
                      changes.mailing?.address_1 || data.payee_payment_config.mailing?.address_1,
                    address_line_2:
                      changes.mailing?.address_2 || data.payee_payment_config.mailing?.address_2,
                    city: changes.mailing?.city || data.payee_payment_config.mailing?.city,
                    state: changes.mailing?.state || data.payee_payment_config.mailing?.state,
                    zip_code:
                      changes.mailing?.zip_code || data.payee_payment_config.mailing?.zip_code,
                  },
                  _.isUndefined
                ),
              },
              _.isUndefined
            );

      try {
        setIsSubmitting(true);

        if (paymentConfig?.id) {
          const payload: UpdatePayeePaymentConfig = {
            company_id: currentCompanyId,
            payee_id: payeeId,
            payment_config_id: paymentConfig.id,
            payment_config: configData,
          };
          await updatePaymentConfig(payload).unwrap();
        } else {
          const payload: CreatePayeePaymentConfig = {
            company_id: currentCompanyId,
            payee_id: payeeId,
            payment_config: configData,
          };
          await createPaymentConfig(payload).unwrap();
        }

        setIsEditing(false);
      } catch (error) {
        const apiError = error as ApiErrorResponse;
        const errorMessages = apiError?.data?.errors || [apiError?.data?.message];

        const errorMessage = Array.isArray(errorMessages)
          ? errorMessages.join(', ')
          : errorMessages || 'Failed to update payment configuration';

        toast.error(errorMessage);
      } finally {
        setIsSubmitting(false);
      }
    },
    [
      payeeId,
      paymentConfig,
      formDefaultValues?.payee_payment_config,
      createPaymentConfig,
      updatePaymentConfig,
      currentCompanyId,
    ]
  );

  const handleToggleEdit = useCallback(() => {
    setIsEditing(!isEditing);
  }, [isEditing]);

  const handleSave = useCallback(() => {
    RHFFormSubmit(onSubmit)();
  }, [RHFFormSubmit, onSubmit]);

  const handleCancel = useCallback(() => {
    methods.reset();
    setIsEditing(false);
  }, [methods]);

  const hasNoPaymentData = useMemo(() => !paymentConfig?.id, [paymentConfig?.id]);

  useImperativeHandle(ref, () => ({
    validate: async () => await methods.trigger(),
    submit: async (targetPayeeId?: number) => {
      await RHFFormSubmit((data) => onSubmit(data))();
    },
    isEditing: () => isEditing || hasNoPaymentData,
  }));

  if (isLoading || isNavigating) {
    return <LoadingSkeleton />;
  }

  const content = (
    <SectionLayout
      title="Payee Payment Configuration"
      isEditing={isEditing || hasNoPaymentData}
      isSubmitting={isSubmitting}
      payeeId={payeeId}
      onToggleEdit={handleToggleEdit}
      onSave={handleSave}
      onCancel={hasNoPaymentData ? undefined : handleCancel}
    >
      <PaymentMethodLayout
        isEditing={isEditing}
        paymentConfig={paymentConfig}
        prefix="payee_payment_config"
      />
    </SectionLayout>
  );

  return (
    <Form methods={methods} onSubmit={RHFFormSubmit(onSubmit)}>
      {content}
    </Form>
  );
});
