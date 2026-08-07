import type { UpdatePayeeChildTrustConfigsBankRequest } from 'src/pages/admin/payees/types';

import _ from 'lodash';
import { z } from 'zod';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useMemo, useState, useEffect, forwardRef, useCallback, useImperativeHandle } from 'react';

import { getFormChanges } from 'src/utils/form/getFormChanges';
import { getApiErrorMessage } from 'src/utils/getApiErrorMessage';

import { useUpdatePayeeChildTrustConfigsBankMutation } from 'src/pages/admin/payees/api';

import { toast } from 'src/components/snackbar';
import { Form } from 'src/components/hook-form';

import { createPaymentMethodSchema } from 'src/sections/admin/payees/utils/schemas/paymentSchema';
import { getPaymentMethodDefaultValues } from 'src/sections/admin/payees/utils/defaultValues/getPaymentDefaultValues';

import { useChildTrustPaymentData } from '../../hooks';
import { SectionLayout, LoadingSkeleton, PaymentMethodLayout } from '../shared';

export const PayeeChildTrustPaymentSectionForm = z.object({
  child_trust_payment_config: createPaymentMethodSchema(),
});

export type PayeeChildTrustPaymentSectionFormData = z.infer<
  typeof PayeeChildTrustPaymentSectionForm
>;

interface PayeeChildTrustPaymentSectionProps {
  payeeId?: number;
  isNavigating?: boolean;
}

export const PayeeChildTrustPaymentSection = forwardRef<
  {
    validate: () => Promise<boolean>;
    submit: (payeeId?: number) => Promise<void>;
    isEditing: () => boolean;
  },
  PayeeChildTrustPaymentSectionProps
>(({ payeeId, isNavigating = false }, ref) => {
  const { currentCompanyId, isLoading, childTrust, childTrustPaymentConfig, isChild, isEmployee } =
    useChildTrustPaymentData(payeeId);

  const [isEditing, setIsEditing] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [updateChildTrustBank] = useUpdatePayeeChildTrustConfigsBankMutation();

  const methods = useForm<PayeeChildTrustPaymentSectionFormData>({
    resolver: zodResolver(PayeeChildTrustPaymentSectionForm),
    defaultValues: {
      child_trust_payment_config: getPaymentMethodDefaultValues(),
    },
    mode: 'onChange',
    reValidateMode: 'onChange',
  });

  const {
    formState: { defaultValues: formDefaultValues },
    handleSubmit: RHFFormSubmit,
  } = methods;

  const accountNumber = methods.watch('child_trust_payment_config.accountNumber');

  const confirmAccountNumber = methods.watch('child_trust_payment_config.confirmAccountNumber');

  useEffect(() => {
    if (confirmAccountNumber) {
      methods.trigger('child_trust_payment_config.confirmAccountNumber');
    }
  }, [accountNumber, confirmAccountNumber, methods]);

  useEffect(() => {
    if (childTrustPaymentConfig) {
      const defaultValues = getPaymentMethodDefaultValues({
        paymentConfig: childTrustPaymentConfig,
      });
      methods.reset({ child_trust_payment_config: defaultValues });
    }
  }, [childTrustPaymentConfig, methods]);

  const onSubmit = useCallback(
    async (data: PayeeChildTrustPaymentSectionFormData) => {
      if (!payeeId || !childTrust?.id || !currentCompanyId) return;

      const changes = getFormChanges({
        defaultValues: formDefaultValues?.child_trust_payment_config || {},
        formValues: data.child_trust_payment_config,
      });

      if (_.isEmpty(changes)) {
        setIsEditing(false);
        return;
      }

      const paymentMethod = changes.method || data.child_trust_payment_config.method;

      const configData =
        paymentMethod === 'direct_deposit'
          ? _.omitBy(
              {
                payment_method: 'direct_deposit',
                bank_name: changes.bankName || data.child_trust_payment_config.bankName,
                routing_number:
                  changes.routingNumber || data.child_trust_payment_config.routingNumber,
                bank_account_number:
                  changes.accountNumber || data.child_trust_payment_config.accountNumber,
                account_holder_name:
                  changes.accountHolderName || data.child_trust_payment_config.accountHolderName,
                account_type: changes.accountType || data.child_trust_payment_config.accountType,
              },
              (val) => _.isUndefined(val) || _.isNull(val) || val === ''
            )
          : _.omitBy(
              {
                payment_method: 'check',
                mailing_address: _.omitBy(
                  {
                    address_type: 'mailing',
                    address_line_1:
                      changes.mailing?.address_1 ||
                      data.child_trust_payment_config.mailing?.address_1,
                    address_line_2:
                      changes.mailing?.address_2 ||
                      data.child_trust_payment_config.mailing?.address_2,
                    city: changes.mailing?.city || data.child_trust_payment_config.mailing?.city,
                    state: changes.mailing?.state || data.child_trust_payment_config.mailing?.state,
                    zip_code:
                      changes.mailing?.zip_code ||
                      data.child_trust_payment_config.mailing?.zip_code,
                  },
                  (val) => _.isUndefined(val) || _.isNull(val) || val === ''
                ),
              },
              (val) => _.isUndefined(val) || _.isNull(val) || val === ''
            );

      try {
        setIsSubmitting(true);

        const payload: UpdatePayeeChildTrustConfigsBankRequest = {
          company_id: currentCompanyId,
          payee_id: payeeId,
          child_trust_id: childTrust.id,
          payment_config: configData,
        };

        await updateChildTrustBank(payload).unwrap();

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
      childTrust,
      formDefaultValues?.child_trust_payment_config,
      updateChildTrustBank,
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

  const hasNoChildTrustPaymentData = useMemo(
    () => !childTrustPaymentConfig?.id,
    [childTrustPaymentConfig?.id]
  );

  useImperativeHandle(ref, () => ({
    validate: async () => (childTrust ? await methods.trigger() : true),
    submit: async (targetPayeeId?: number) => {
      await RHFFormSubmit((data) => onSubmit(data))();
    },
    isEditing: () => isEditing || hasNoChildTrustPaymentData,
  }));

  if (isLoading || isNavigating) {
    return <LoadingSkeleton />;
  }

  if (!isChild || !isEmployee || !childTrust) {
    return null;
  }

  const content = (
    <SectionLayout
      title="Child Trust Payment Configuration"
      isEditing={isEditing || hasNoChildTrustPaymentData}
      isSubmitting={isSubmitting}
      payeeId={payeeId}
      onToggleEdit={handleToggleEdit}
      onSave={handleSave}
      onCancel={handleCancel}
    >
      <PaymentMethodLayout
        isEditing={isEditing}
        paymentConfig={childTrustPaymentConfig}
        prefix="child_trust_payment_config"
      />
    </SectionLayout>
  );

  return (
    <Form methods={methods} onSubmit={RHFFormSubmit(onSubmit)}>
      {content}
    </Form>
  );
});
