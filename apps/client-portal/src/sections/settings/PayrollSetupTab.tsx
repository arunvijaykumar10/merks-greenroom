import type { Company } from 'src/pages/common/companies/types';

import _ from 'lodash';
import { z } from 'zod';
import dayjs from 'dayjs';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';

import LoadingButton from '@mui/lab/LoadingButton';
import { Box, Card, Stack, Button, Drawer, IconButton, Typography } from '@mui/material';

import { useSelector } from 'src/redux/store';
import { useCompany, useDownloader } from 'src/hooks';
import { selectCurrentCompanyId } from 'src/redux/slice/selectors';
import { useDownloadBoilerplateCostCodesMutation } from 'src/pages/common/api';
import {
  useCreatePayrollConfigMutation,
  useUpdatePayrollConfigMutation,
  useDownloadCompanyCostCodesMutation,
} from 'src/pages/common/companies/api';

import { Form } from 'src/components/hook-form';
import { Iconify } from 'src/components/iconify';
import { ImageContainer } from 'src/components/image';
import { DownloadSection } from 'src/components/download-section';
import { PayrollConfigSection } from 'src/components/form-sections/PayrollConfigSection';

import { SignatureForm } from 'src/sections/admin/dashboard/forms/signature';
import { CostCodesForm } from 'src/sections/admin/dashboard/forms/cost-codes';

const formatPayFrequency = (frequency: string) => {
  const frequencyMap: Record<string, string> = {
    weekly: 'Weekly',
    biweekly: 'Bi-Weekly',
  };
  return frequencyMap[frequency] || frequency;
};

const payrollSchema = z.object({
  pay_frequency: z.string().min(1, 'Pay frequency is required'),
  pay_period: z.string().min(1, 'Pay period is required'),
  pay_schedule_start_date: z.string().min(1, 'Start date is required'),
  check_start_number: z
    .union([z.string(), z.number()])
    .refine((val) => _.isFinite(_.toNumber(val)), {
      message: 'Check Number must be a number',
    })
    .refine((val) => _.toNumber(val) !== 0, {
      message: 'Check Number cannot be zero',
    })
    .refine(
      (val) => {
        const numStr = String(val);
        return numStr.length >= 4 && numStr.length <= 6;
      },
      {
        message: 'Check Number must be between 4-6 digits',
      }
    ),
});

type PayrollFormData = z.infer<typeof payrollSchema>;

interface PayrollConfigFormProps {
  onClose: () => void;
  company: Company | undefined;
}

function PayrollConfigForm({ onClose, company }: Readonly<PayrollConfigFormProps>) {
  const [createPayrollConfig, { isLoading: isCreating }] = useCreatePayrollConfigMutation();
  const [updatePayrollConfig, { isLoading: isUpdating }] = useUpdatePayrollConfigMutation();
  const currentCompanyId = useSelector(selectCurrentCompanyId);

  const defaultValues = {
    pay_frequency: company?.payroll_config?.frequency || '',
    pay_period: company?.payroll_config?.period || '',
    pay_schedule_start_date: company?.payroll_config?.start_date || '',
    check_start_number: company?.payroll_config?.check_start_number?.toString() || '',
  };

  const methods = useForm({
    defaultValues,
    resolver: zodResolver(payrollSchema),
    values: defaultValues,
  });

  const { handleSubmit } = methods;

  const onSubmit = async (data: PayrollFormData) => {
    const payrollConfig = {
      frequency: data.pay_frequency,
      period: data.pay_period,
      start_date: data.pay_schedule_start_date,
      check_start_number: Number(data.check_start_number),
    };

    if (company?.payroll_config?.id) {
      await updatePayrollConfig({ companyId: currentCompanyId, payroll_config: payrollConfig });
    } else {
      await createPayrollConfig({ companyId: currentCompanyId, payroll_config: payrollConfig });
    }

    onClose();
  };

  return (
    <Form methods={methods} onSubmit={handleSubmit(onSubmit)}>
      <Stack spacing={3}>
        <PayrollConfigSection namePrefix="" isEditMode={!!company?.payroll_config?.id} />

        <LoadingButton
          type="submit"
          variant="contained"
          loading={isCreating || isUpdating}
          fullWidth
        >
          Save
        </LoadingButton>
      </Stack>
    </Form>
  );
}

// ----------------------------------------------------------------------=======

export function PayrollSetupTab() {
  const currentCompanyId = useSelector(selectCurrentCompanyId);
  const { company } = useCompany(currentCompanyId);
  const { downloadFile } = useDownloader();

  const [isSignatureFormOpen, setIsSignatureFormOpen] = useState(false);
  const [isPayrollFormOpen, setIsPayrollFormOpen] = useState(false);
  const [isCostCodesFormOpen, setIsCostCodesFormOpen] = useState(false);

  const [downloadBoilerPlateCostCodes] = useDownloadBoilerplateCostCodesMutation();
  const [downloadCompanyCostCodes] = useDownloadCompanyCostCodesMutation();

  const hasCostCodeConfig = company?.company_cost_codes;
  const companyName = company?.name?.replace(' ', '_') || 'Company';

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

  const getPayrollStatus = () => {
    if (!company?.payroll_config) return 'not_configured';

    const { frequency, period, start_date, check_start_number } = company.payroll_config;
    const hasAllFields = frequency && period && start_date && check_start_number;

    return hasAllFields ? 'completed' : 'partially_completed';
  };

  const payrollStatus = getPayrollStatus();

  const getSignatureStatus = () => {
    if (!company) return 'not_configured';

    const hasSignature = company.signature_url;
    const hasSecondarySignature = company.secondary_signature_url;
    const signatureType = company.signature_type;

    if (signatureType === 'single' && hasSignature) return 'completed';
    if (signatureType === 'double' && hasSignature && hasSecondarySignature) return 'completed';
    if (hasSignature || hasSecondarySignature) return 'partially_completed';

    return 'not_configured';
  };

  const signatureStatus = getSignatureStatus();

  return (
    <Stack spacing={3}>
      <Typography variant="h5">Payroll Setup</Typography>
      <Card sx={{ p: 3 }}>
        <Stack spacing={3}>
          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <Typography variant="h6">Payroll Configuration</Typography>
            {payrollStatus !== 'not_configured' && (
              <IconButton onClick={() => setIsPayrollFormOpen(true)} size="small">
                <Iconify icon="solar:pen-bold" />
              </IconButton>
            )}
          </Box>

          {company?.payroll_config && (
            <Stack spacing={2}>
              <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 2 }}>
                <Box>
                  <Typography variant="body2" color="text.secondary">
                    Pay Frequency
                  </Typography>
                  <Typography variant="body1">
                    {company.payroll_config.frequency
                      ? formatPayFrequency(company.payroll_config.frequency)
                      : 'Not set'}
                  </Typography>
                </Box>
                <Box>
                  <Typography variant="body2" color="text.secondary">
                    Pay Period
                  </Typography>
                  <Typography variant="body1">
                    {company.payroll_config.period || 'Not set'}
                  </Typography>
                </Box>
                <Box>
                  <Typography variant="body2" color="text.secondary">
                    Project Start Date
                  </Typography>
                  <Typography variant="body1">
                    {company.payroll_config.start_date
                      ? dayjs(company.payroll_config.start_date).format('MM/DD/YYYY')
                      : 'Not set'}
                  </Typography>
                </Box>
              </Box>
            </Stack>
          )}

          {payrollStatus === 'not_configured' && (
            <Button
              variant="contained"
              onClick={() => setIsPayrollFormOpen(true)}
              startIcon={<Iconify icon="solar:add-circle-bold" />}
            >
              Configure Payroll
            </Button>
          )}
        </Stack>
      </Card>

      <Card sx={{ p: 3 }}>
        <Stack spacing={3}>
          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <Typography variant="h6">Chart of Accounts</Typography>
            <IconButton onClick={() => setIsCostCodesFormOpen(true)} size="small">
              <Iconify icon="solar:pen-bold" />
            </IconButton>
          </Box>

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
        </Stack>
      </Card>

      <Card sx={{ p: 3 }}>
        <Stack spacing={3}>
          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <Typography variant="h6">Signatures</Typography>
            {signatureStatus === 'completed' || signatureStatus === 'partially_completed' ? (
              <IconButton onClick={() => setIsSignatureFormOpen(true)} size="small">
                <Iconify icon="solar:pen-bold" />
              </IconButton>
            ) : (
              <Button
                variant="contained"
                onClick={() => setIsSignatureFormOpen(true)}
                startIcon={<Iconify icon="solar:add-circle-bold" />}
              >
                Configure Check Signatures
              </Button>
            )}
          </Box>

          {company?.signature_type && (
            <Stack spacing={2}>
              <Typography variant="body2" color="text.secondary">
                Policy:{' '}
                {company.signature_type === 'single' ? 'Single Signature' : 'Double Signature'}
              </Typography>

              <Stack direction="row" spacing={3}>
                {company.signature_url && (
                  <Box flex={1}>
                    <Typography variant="subtitle2" sx={{ mb: 1 }}>
                      Primary Signature
                    </Typography>
                    <ImageContainer src={company.signature_url} alt="Primary Signature" />
                  </Box>
                )}

                {company.signature_type === 'double' && company.secondary_signature_url && (
                  <Box flex={1}>
                    <Typography variant="subtitle2" sx={{ mb: 1 }}>
                      Secondary Signature
                    </Typography>
                    <ImageContainer
                      src={company.secondary_signature_url}
                      alt="Secondary Signature"
                    />
                  </Box>
                )}
              </Stack>

              <Box sx={{ p: 2, gap: 2, mt: 2 }}>
                <Box>
                  <Typography variant="body2" color="text.secondary">
                    Check Number
                  </Typography>
                  <Typography variant="body1">
                    {company.payroll_config?.check_start_number || 'Not set'}
                  </Typography>
                </Box>
                <Box sx={{ mt: 1 }}>
                  <Typography variant="body2" color="text.secondary">
                    Live Check Delivery
                  </Typography>
                  <Typography variant="body1">
                    {company.payroll_config?.check_delivery_preference ===
                    'Send directly to beneficiaries'
                      ? 'Send directly to beneficiaries'
                      : "Send to employer's registered address"}
                  </Typography>
                </Box>
              </Box>
            </Stack>
          )}
        </Stack>
      </Card>

      <Drawer anchor="right" open={isPayrollFormOpen} onClose={() => setIsPayrollFormOpen(false)}>
        <Box sx={{ width: 500, p: 3, minHeight: '100%', display: 'flex', flexDirection: 'column' }}>
          <Box
            sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}
          >
            <Typography variant="h4">Payroll Configuration</Typography>
            <IconButton onClick={() => setIsPayrollFormOpen(false)}>
              <Iconify icon="solar:close-circle-bold" />
            </IconButton>
          </Box>
          <PayrollConfigForm onClose={() => setIsPayrollFormOpen(false)} company={company} />
        </Box>
      </Drawer>

      <Drawer
        anchor="right"
        open={isSignatureFormOpen}
        onClose={() => setIsSignatureFormOpen(false)}
      >
        <Box sx={{ width: 600, p: 3, minHeight: '100%', display: 'flex', flexDirection: 'column' }}>
          <Box
            sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}
          >
            <Typography variant="h4">Configure Check Signatures</Typography>
            <IconButton onClick={() => setIsSignatureFormOpen(false)}>
              <Iconify icon="solar:close-circle-bold" />
            </IconButton>
          </Box>
          <SignatureForm onClose={() => setIsSignatureFormOpen(false)} isViewMode={false} />
        </Box>
      </Drawer>

      <Drawer
        anchor="right"
        open={isCostCodesFormOpen}
        onClose={() => setIsCostCodesFormOpen(false)}
      >
        <Box sx={{ width: 600, p: 3, minHeight: '100%', display: 'flex', flexDirection: 'column' }}>
          <Box
            sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}
          >
            <Typography variant="h4">Chart of Accounts</Typography>
            <IconButton onClick={() => setIsCostCodesFormOpen(false)}>
              <Iconify icon="solar:close-circle-bold" />
            </IconButton>
          </Box>
          <CostCodesForm onClose={() => setIsCostCodesFormOpen(false)} />
        </Box>
      </Drawer>
    </Stack>
  );
}
