import _ from 'lodash';
import { useRef, useState } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';

import { Box, Stack } from '@mui/material';
import LoadingButton from '@mui/lab/LoadingButton';

import { getFormChanges } from 'src/utils/form/getFormChanges';

import { useSelector } from 'src/redux/store';
import { useCompany, useS3Upload } from 'src/hooks';
import { selectCurrentCompanyId } from 'src/redux/slice/selectors';
import {
  useUpdateMutation,
  useAttachFileToRecordMutation,
  useUpdatePayrollConfigMutation,
} from 'src/pages/common/companies/api';

import { Form } from 'src/components/hook-form';

import { signatureSchema } from './validation';
import { SignatureContent } from './SignatureContent';
import { getSignatureDefaultValues } from './defaultValues';

import type { SignatureFormData } from './validation';

const dataURLToBlob = (dataURL: string): Blob => {
  const [header, base64] = _.split(dataURL, ',', 2);
  const mime = _.get(_.split(_.split(header, ':')[1], ';'), 0, 'application/octet-stream');
  const binary = atob(base64);
  const u8arr = Uint8Array.from(binary, (char) => char.codePointAt(0)!);
  return new Blob([u8arr], { type: mime });
};

interface SignatureFormProps {
  onClose: () => void;
  isViewMode: boolean;
}

export const SignatureForm = ({ onClose, isViewMode }: SignatureFormProps) => {
  const drawerRef = useRef<HTMLDivElement>(null);
  const currentCompanyId = useSelector(selectCurrentCompanyId);
  const { company } = useCompany(currentCompanyId);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [isUploading, setIsUploading] = useState<boolean>(false);
  const { uploadFile, status } = useS3Upload();

  const [attachFileToRecord] = useAttachFileToRecordMutation();
  const [updateCompany] = useUpdateMutation();
  const [updatePayrollConfig] = useUpdatePayrollConfigMutation();

  const defaultValues = getSignatureDefaultValues(company);

  const formMethods = useForm({
    defaultValues,
    resolver: zodResolver(signatureSchema),
    mode: 'onChange',
  });

  const { handleSubmit, control } = formMethods;
  const watchedValues = useWatch({ control });
  const isFormValid = () => {
    if (status === 'uploading') {
      return false;
    }

    const changedValues = getFormChanges({ defaultValues, formValues: watchedValues });

    const hasNullDeliveryPreference = company?.payroll_config?.check_delivery_preference === '';

    return !_.isEmpty(changedValues) || hasNullDeliveryPreference;
  };

  const attachSignatures = async (
    signatures: { key: string; documentType: 'primary_signature' | 'secondary_signature' }[],
    signaturePolicy: 'single' | 'double'
  ) => {
    if (_.isEmpty(signatures)) return;

    const fileContent = {
      company: {
        ..._.zipObject(
          _.map(signatures, ({ documentType }) =>
            documentType === 'primary_signature' ? 'signature' : 'secondary_signature'
          ),
          _.map(signatures, 'key')
        ),
        signature_type: signaturePolicy,
      },
    };

    await attachFileToRecord({ companyId: currentCompanyId, body: fileContent });
  };

  const processSignatures = async (data: SignatureFormData) => {
    const signatures: {
      key: string;
      documentType: 'primary_signature' | 'secondary_signature';
    }[] = [];

    if (
      data.signature_policy === 'single' &&
      data.primary_signature &&
      !_.includes(data.primary_signature, 'active_storage')
    ) {
      signatures.push({ key: data.primary_signature, documentType: 'primary_signature' });
    }

    if (
      data.signature_policy === 'double' &&
      data.primary_signature &&
      !_.includes(data.primary_signature, 'active_storage')
    ) {
      signatures.push({ key: data.primary_signature, documentType: 'primary_signature' });
    }

    if (
      data.signature_policy === 'double' &&
      data.secondary_signature &&
      !_.includes(data.secondary_signature, 'active_storage')
    ) {
      if (data.secondary_signature_type === 'draw') {
        const blob = dataURLToBlob(data.secondary_signature);
        const file = new File([blob], 'secondary_signature', { type: 'image/png' });
        const result = await uploadFile(file);
        signatures.push({ key: result.key, documentType: 'secondary_signature' });
      } else {
        signatures.push({ key: data.secondary_signature, documentType: 'secondary_signature' });
      }
    }

    await attachSignatures(signatures, data.signature_policy);

    if (data.signature_policy !== defaultValues.signature_policy) {
      await updateCompany({
        companyId: currentCompanyId,
        company: {
          signature_type: data.signature_policy,
          ...(data.signature_policy === 'single' && { secondary_signature_url: null }),
        },
      });
    }
  };

  const onSubmit = async (data: SignatureFormData) => {
    setIsSubmitting(true);
    const changedValues = getFormChanges({ defaultValues, formValues: data });

    const hasNullDeliveryPreference = company?.payroll_config?.check_delivery_preference === '';

    if (_.isEmpty(changedValues) && !hasNullDeliveryPreference) {
      onClose();
      return;
    }

    const signatureFields = [
      'signature_policy',
      'primary_signature',
      'secondary_signature',
      'secondary_signature_type',
    ];
    const hasSignatureChanges = signatureFields.some((field) => field in changedValues);

    if (hasSignatureChanges) {
      await processSignatures(data);
    }

    if (
      'check_start_number' in changedValues ||
      'check_delivery_preference' in changedValues ||
      hasNullDeliveryPreference
    ) {
      const payrollUpdate: {
        check_start_number?: number;
        check_delivery_preference?: string;
      } = {};

      if ('check_start_number' in changedValues && data.check_start_number) {
        payrollUpdate.check_start_number = Number(data.check_start_number);
      }

      if ('check_delivery_preference' in changedValues || hasNullDeliveryPreference) {
        payrollUpdate.check_delivery_preference = data.check_delivery_preference;
      }

      if (Object.keys(payrollUpdate).length > 0) {
        await updatePayrollConfig({
          companyId: currentCompanyId,
          payroll_config: payrollUpdate,
        });
      }
    }

    setIsSubmitting(false);
    onClose();
  };

  return (
    <Box
      ref={drawerRef}
      sx={{
        display: 'flex',
        flexDirection: 'column',
        height: '100%',
      }}
    >
      <Form methods={formMethods} onSubmit={handleSubmit(onSubmit)} id="signature-form">
        <SignatureContent isViewMode={isViewMode} onUploadingChange={setIsUploading} />
      </Form>

      {!isViewMode && (
        <Box sx={{ mt: 'auto', pb: 2, px: 2 }}>
          <Stack direction="row" justifyContent="center">
            <LoadingButton
              type="submit"
              form="signature-form"
              variant="contained"
              color="primary"
              fullWidth
              loading={isSubmitting || isUploading}
              disabled={!isFormValid() || isUploading}
            >
              Save
            </LoadingButton>
          </Stack>
        </Box>
      )}
    </Box>
  );
};
