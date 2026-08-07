import _ from 'lodash';
import { useRef, useMemo, useEffect } from 'react';
import { useWatch, useFormContext } from 'react-hook-form';

import { Box, Stack, Divider, Typography } from '@mui/material';

import { useLabelShrink } from 'src/hooks/useLabelShrink';

import { useS3Upload } from 'src/hooks';

import { ImageContainer } from 'src/components/image';
import { LabelWithIcon } from 'src/components/LabelWithIcon';
import { RHFRadioGroup, CanvasSignature } from 'src/components/hook-form';
import {
  CustomRHFTextField,
  CustomRHFRadioGroup,
  DocumentUploadField,
} from 'src/components/form-fields';

interface SignatureContentProps {
  isViewMode: boolean;
  onUploadingChange?: (isUploading: boolean) => void;
}

export const SignatureContent = ({ isViewMode, onUploadingChange }: SignatureContentProps) => {
  const { watch, setValue } = useFormContext();
  const formValues = watch();
  const checkStartNumber = useWatch({ name: 'check_start_number' });
  const signaturePolicy = useWatch({ name: 'signature_policy' });
  const { status } = useS3Upload();
  const { shrink: shrinkCheckNumber, labelRef: labelRefCheckNumber } = useLabelShrink();

  const isUploading = useMemo(() => status === 'uploading', [status]);

  useEffect(() => {
    onUploadingChange?.(isUploading);
  }, [isUploading, onUploadingChange]);

  const prevPolicy = useRef(signaturePolicy);

  useEffect(() => {
    // Clear secondary signature when switching to single policy
    if (prevPolicy.current !== signaturePolicy && signaturePolicy === 'single') {
      setValue('secondary_signature', null);
      setValue('secondary_signature_type', null);
      prevPolicy.current = signaturePolicy;
    }
  }, [signaturePolicy, setValue]);

  if (isViewMode) {
    return (
      <Stack spacing={2}>
        <Box sx={{ mb: 2 }}>
          <Typography variant="h5" color="text.secondary" sx={{ mb: 0.5 }}>
            Check Number
          </Typography>
          <Typography variant="h6">{formValues?.check_start_number || 'Not set'}</Typography>
        </Box>
        <Box sx={{ mb: 2 }}>
          <Typography variant="h5" color="text.secondary" sx={{ mb: 0.5 }}>
            Live Check Delivery Preference
          </Typography>
          <Typography variant="h6">
            {formValues?.check_delivery_preference === 'Send directly to beneficiaries'
              ? 'Send to directly to beneficiaries'
              : "Send to employer's registered address"}
          </Typography>
        </Box>
        <Box sx={{ mb: 2 }}>
          <Typography variant="h5" color="text.secondary" sx={{ mb: 0.5 }}>
            Signature Policy
          </Typography>
          <Typography variant="h6">{_.startCase(formValues?.signature_policy)}</Typography>
        </Box>
        {formValues.signature_policy === 'single' && (
          <ImageContainer src={formValues?.primary_signature} alt="Primary signature" />
        )}
        {formValues.signature_policy === 'double' && (
          <>
            <Box sx={{ mb: 2 }}>
              <Typography variant="h5" color="text.secondary" sx={{ mb: 0.5 }}>
                Primary Signature
              </Typography>
              <ImageContainer src={formValues?.primary_signature} alt="image" />
            </Box>
            <Box sx={{ mb: 2 }}>
              <Typography variant="h5" color="text.secondary" sx={{ mb: 0.5 }}>
                Secondary Signature
              </Typography>
              <ImageContainer src={formValues?.secondary_signature} alt="image" />
            </Box>
          </>
        )}
      </Stack>
    );
  }

  return (
    <Stack spacing={4}>
      <Box sx={{ display: 'flex', gap: 4, alignItems: 'flex-start' }}>
        <Box sx={{ flex: 1 }}>
          <Typography variant="h5" gutterBottom>
            Check Number
          </Typography>
          <CustomRHFTextField
            name="check_start_number"
            label={
              <LabelWithIcon
                label="Check Number"
                showIcon={shrinkCheckNumber || Boolean(checkStartNumber)}
                title="This is the starting check number for this payroll. The system will use this number and increment sequentially for each check."
              />
            }
            type="number"
            sx={{ width: 150 }}
            slotProps={{
              htmlInput: { maxLength: 6 },
              inputLabel: { ref: labelRefCheckNumber },
            }}
          />
        </Box>
        <Box sx={{ flex: 1 }}>
          <Typography variant="h5" gutterBottom>
            Live Check Delivery Preference
          </Typography>
          <RHFRadioGroup
            name="check_delivery_preference"
            options={[
              {
                label: "Send to employer's registered address",
                value: "Send to employer's registered address",
              },
              { label: 'Send directly to beneficiaries', value: 'Send directly to beneficiaries' },
            ]}
          />
        </Box>
      </Box>
      <Box>
        <Typography variant="h5" gutterBottom>
          Signature Policy
        </Typography>
        <CustomRHFRadioGroup
          name="signature_policy"
          row
          options={[
            { label: 'Single', value: 'single' },
            { label: 'Double', value: 'double' },
          ]}
        />
      </Box>

      {signaturePolicy === 'single' && (
        <Box>
          <Typography variant="h5" gutterBottom>
            Primary Signature
          </Typography>
          <Box mt={2}>
            <DocumentUploadField
              name="primary_signature"
              label="Upload Primary Signature"
              accept=".png,.jpg,.jpeg ,.heic,.heif,.webp"
              maxSize={5}
              showPreview
            />
          </Box>
        </Box>
      )}

      {signaturePolicy === 'double' && (
        <Stack spacing={4}>
          <Box>
            <Typography variant="h5" gutterBottom>
              Primary Signature
            </Typography>
            <Box mt={2}>
              <DocumentUploadField
                name="primary_signature"
                label="Upload Primary Signature"
                accept=".png,.jpg,.jpeg,.heic,.heif,.webp"
                maxSize={5}
                showPreview
              />
            </Box>
          </Box>

          <Divider />

          <Box>
            <Typography variant="h5" gutterBottom>
              Secondary Signature
            </Typography>
            <CustomRHFRadioGroup
              name="secondary_signature_type"
              row
              options={[
                { label: 'Upload', value: 'upload' },
                { label: 'Draw', value: 'draw' },
              ]}
              extraActions={() => setValue('secondary_signature', null)}
            />
            <Box mt={2} mb={3}>
              {formValues.secondary_signature_type === 'upload' && (
                <DocumentUploadField
                  name="secondary_signature"
                  label="Upload Secondary Signature"
                  accept=".png,.jpg,.jpeg,.heic,.heif,.webp"
                  maxSize={5}
                  showPreview
                />
              )}
              {formValues.secondary_signature_type === 'draw' && (
                <CanvasSignature name="secondary_signature" />
              )}
            </Box>
          </Box>
        </Stack>
      )}
    </Stack>
  );
};
