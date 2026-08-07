import { useMemo, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';

import LoadingButton from '@mui/lab/LoadingButton';
import { Box, Card, Stack, Typography, CardContent } from '@mui/material';

import { useDownloader } from 'src/hooks';
import { useSelector } from 'src/redux/store';
import { selectCurrentCompanyId } from 'src/redux/slice/selectors';
import { useDownloadBoilerplateCostCodesMutation } from 'src/pages/common/api';
import {
  useGetCompanyQuery,
  useResetCostCodesMutation,
  useCreateCompanyCostCodesMutation,
  useDownloadCompanyCostCodesMutation,
} from 'src/pages/common/companies/api';

import { toast } from 'src/components/snackbar';
import { Form } from 'src/components/hook-form';
import { ConfirmDialog } from 'src/components/custom-dialog';
import { DownloadSection } from 'src/components/download-section';
import { CustomRHFRadioGroup, DocumentUploadField } from 'src/components/form-fields';

import { costCodesSchema } from './validation';

import type { CostCodesFormData } from './validation';

interface ApiError {
  status: number;
  data: {
    error: string;
  };
}

const getCostCodesDefaultValues = () => ({
  is_boiler_plate_code: 'no' as const,
  cost_codes_file: null,
});

export const CostCodesForm = ({
  onClose,
  isViewMode = false,
  onSubmittingChange,
}: {
  onClose?: () => void;
  isViewMode?: boolean;
  onSubmittingChange?: (isSubmitting: boolean) => void;
}) => {
  const formMethods = useForm<CostCodesFormData>({
    defaultValues: getCostCodesDefaultValues(),
    resolver: zodResolver(costCodesSchema),
    mode: 'onChange',
  });
  const { handleSubmit, watch } = formMethods;
  const [showConfirmDialog, setShowConfirmDialog] = useState(false);

  const { downloadFile } = useDownloader();
  const currentCompanyId = useSelector(selectCurrentCompanyId);

  const [createCompanyCostCodes, { isLoading: isCreating }] = useCreateCompanyCostCodesMutation();
  const [resetCostCodes, { isLoading: isResetting }] = useResetCostCodesMutation();
  const [downloadBoilerPlateCostCodes] = useDownloadBoilerplateCostCodesMutation();
  const [downloadCompanyCostCodes] = useDownloadCompanyCostCodesMutation();
  const { data: companyResponse } = useGetCompanyQuery(currentCompanyId, {
    skip: !currentCompanyId,
  });

  const hasCostCodeConfig = useMemo(
    () => companyResponse?.data?.company?.company_cost_codes,
    [companyResponse?.data?.company?.company_cost_codes]
  );

  const isUsingBoilerPlateCodes = useMemo(
    () => companyResponse?.data?.company?.company_cost_code_type === 'boilerplate',
    [companyResponse?.data?.company?.company_cost_code_type]
  );

  const companyName = useMemo(
    () => companyResponse?.data?.company?.name.replace(' ', '_') || 'Company',
    [companyResponse?.data?.company?.name]
  );

  const isBoilerPlateCode = watch('is_boiler_plate_code');

  const handleDownloadBoilerPlateCostCodes = async () => {
    const result = await downloadBoilerPlateCostCodes();
    if (result.data) {
      downloadFile(result.data, 'Greenroom_Cost_Codes');
    }
  };

  const handleDownloadCompanyCostCodes = async () => {
    const result = await downloadCompanyCostCodes(currentCompanyId);
    if (result.data) {
      downloadFile(result.data, `${companyName}_Cost_Codes`);
    }
  };

  const onSubmit = async (data: CostCodesFormData) => {
    onSubmittingChange?.(true);
    if (data.is_boiler_plate_code === 'yes' && hasCostCodeConfig) {
      setShowConfirmDialog(true);
      return;
    }

    try {
      if (data.is_boiler_plate_code === 'yes') {
        await resetCostCodes(currentCompanyId).unwrap();
        toast.success('Cost codes reset to Greenroom defaults successfully');
      } else {
        await createCompanyCostCodes({
          companyId: currentCompanyId,
          file: data.cost_codes_file,
        }).unwrap();
        toast.success('Cost codes uploaded successfully');
      }
      onSubmittingChange?.(false);
      onClose?.();
    } catch (error: unknown) {
      const apiError = error as ApiError;
      const errorMessage =
        apiError?.data?.error || 'Failed to update cost codes. Please try again.';
      onSubmittingChange?.(false);
      toast.error(errorMessage);
    }
  };

  const handleConfirmReset = async () => {
    try {
      await resetCostCodes(currentCompanyId).unwrap();
      toast.success('Cost codes reset to Greenroom defaults successfully');
      setShowConfirmDialog(false);
      onClose?.();
    } catch (error: unknown) {
      const apiError = error as ApiError;
      const errorMessage = apiError?.data?.error || 'Failed to reset cost codes. Please try again.';
      toast.error(errorMessage);
      setShowConfirmDialog(false);
    }
  };

  if (isViewMode) {
    return (
      <Box>
        <DownloadSection
          label="Company's Cost Codes"
          description="Download the cost codes currently configured for your company."
          onClick={handleDownloadCompanyCostCodes}
        />
      </Box>
    );
  }

  return (
    <Form
      methods={formMethods}
      onSubmit={handleSubmit(onSubmit)}
      disabled={isCreating || isResetting}
    >
      <Stack sx={{ height: '100%' }}>
        <Stack spacing={3} sx={{ flexGrow: 1, overflowY: 'auto' }}>
          <DownloadSection
            label={hasCostCodeConfig ? "Company's Cost Codes" : "Greenroom's Template"}
            description={
              hasCostCodeConfig
                ? 'Download a copy of your current company cost codes (.csv).'
                : 'Download the official Greenroom template (.csv) to start with.'
            }
            onClick={
              hasCostCodeConfig
                ? handleDownloadCompanyCostCodes
                : handleDownloadBoilerPlateCostCodes
            }
          />

          <Card variant="outlined" sx={{ borderRadius: 2 }}>
            <CardContent>
              <Typography variant="subtitle1" fontWeight={600} gutterBottom>
                {hasCostCodeConfig ? 'Update Cost Codes' : 'Set Up Cost Codes'}
              </Typography>
              <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
                {hasCostCodeConfig
                  ? 'Choose how you want to update your existing cost codes.'
                  : "Would you like to use Greenroom's predefined cost codes or upload your own?"}
              </Typography>

              <CustomRHFRadioGroup
                name="is_boiler_plate_code"
                options={
                  hasCostCodeConfig
                    ? [
                        {
                          label: 'Reset to Greenroom cost code',
                          value: 'yes',
                          disabled: isUsingBoilerPlateCodes,
                          infoMsg: isUsingBoilerPlateCodes
                            ? "You are already using Greenroom's cost codes"
                            : undefined,
                        },
                        { label: 'Update existing cost codes', value: 'no' },
                      ]
                    : [
                        { label: "Yes, use Greenroom's cost code", value: 'yes' },
                        { label: 'No, upload my own', value: 'no' },
                      ]
                }
                sx={{ mb: 2 }}
              />

              {isBoilerPlateCode === 'no' && (
                <DocumentUploadField
                  name="cost_codes_file"
                  accept=".csv"
                  label="Upload Cost Codes"
                  infoMessage="Supported formats: .csv"
                  skipS3Upload
                />
              )}
            </CardContent>
          </Card>
        </Stack>

        <Box sx={{ borderTop: 1, borderColor: 'divider', mt: 2 }}>
          <Stack spacing={1}>
            <LoadingButton
              type="submit"
              variant="contained"
              size="large"
              fullWidth
              loading={isCreating || isResetting}
            >
              {hasCostCodeConfig ? 'Save Changes' : 'Setup Codes'}
            </LoadingButton>
          </Stack>
        </Box>
      </Stack>

      <ConfirmDialog
        open={showConfirmDialog}
        onClose={() => setShowConfirmDialog(false)}
        title="Reset Cost Codes"
        content="If you submit, your cost codes will be reset to Greenroom cost codes."
        action={
          <LoadingButton variant="contained" color="primary" onClick={handleConfirmReset}>
            Submit
          </LoadingButton>
        }
      />
    </Form>
  );
};
