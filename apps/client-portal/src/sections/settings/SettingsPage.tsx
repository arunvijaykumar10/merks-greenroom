import { z } from 'zod';
import { useForm } from 'react-hook-form';
import { useState, useEffect } from 'react';
import { varAlpha } from 'minimal-shared/utils';
import { useBoolean } from 'minimal-shared/hooks';
import { zodResolver } from '@hookform/resolvers/zod';

import { Box, Tab, Card, Tabs, Stack, Paper, Button, Container, Typography } from '@mui/material';

import { primary } from 'src/theme';
import { useGetCompanyQuery, useUpdateActivationMutation } from 'src/pages/common/companies/api';

import { toast } from 'src/components/snackbar';
import { Iconify } from 'src/components/iconify';
import { EmptyContent } from 'src/components/empty-content';
import { ConfirmDialog } from 'src/components/custom-dialog';

import { useAuthContext } from 'src/auth/hooks';
import { OnboardingGuard } from 'src/auth/guard/OnboardingGuard';

import { UnionsTab } from './UnionsTab';
import { BankSetupTab } from './BankSetupTab';
import { GeneralTab } from './general/GeneralTab';
import { PayrollSetupTab } from './PayrollSetupTab';
import { UserManagementTab } from './UserManagementTab';
import { OnboardingDocumentsTab } from './OnboardingDocumentsTab';

import type { SettingsFormData } from './types';

const TABS = [
  { value: 'general', label: 'General' },
  { value: 'unions', label: 'Unions' },
  { value: 'usermanagement', label: 'User Management' },
  { value: 'onboardingdocuments', label: 'Onboarding documents' },
  { value: 'payrollsetup', label: 'Payroll setup' },
  { value: 'banksetup', label: 'Bank Setup' },
];

const defaultValues: SettingsFormData = {
  productionName: '',
  productionType: '',
  contactEmail: '',
  productionStartDate: null,
  productionEndDate: null,
  address: {
    address_1: '',
    address_2: '',
    city: '',
    state: '',
    zip_code: '',
  },
  fein: '',
  has_class_codes: false,
};

const createValidationSchema = () =>
  z
    .object({
      selectedUnions: z.record(z.string(), z.boolean()).optional(),
      agreement: z.string(),
      aeaProductionId: z.string(),
      aeaProductionTitle: z.string(),
      aeaBusinessRep: z.string().nullable(),
    })
    .passthrough()
    .superRefine((data, ctx) => {
      if (data.selectedUnions?.Actor_s_Equity_Association) {
        if (data.agreement.trim() === '') {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            path: ['agreement'],
            message: 'Agreement is required when AEA is selected',
          });
        }
        if (data.aeaProductionId.trim() === '') {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            path: ['aeaProductionId'],
            message: 'AEA Production ID is required when AEA is selected',
          });
        }
        if (data.aeaProductionTitle.trim() === '') {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            path: ['aeaProductionTitle'],
            message: 'AEA Production Title is required when AEA is selected',
          });
        }
        if (data.aeaBusinessRep === null || data.aeaBusinessRep.trim() === '') {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            path: ['aeaBusinessRep'],
            message: 'AEA Business Representative is required when AEA is selected',
          });
        }
      }
    });

const renderTabContentByType = (currentTab: string, isActive: boolean, methods: any) => {
  if (!isActive) {
    return (
      <Paper sx={{ p: 4, textAlign: 'center' }}>
        <Typography variant="h6" color="text.disabled">
          <EmptyContent
            title="Company is deactivated"
            description="Please activate the company to access company"
            sx={{ py: 10 }}
          />
        </Typography>
      </Paper>
    );
  }

  switch (currentTab) {
    case 'general':
      return <GeneralTab methods={methods} />;
    case 'unions':
      return <UnionsTab />;
    case 'usermanagement':
      return <UserManagementTab />;
    case 'onboardingdocuments':
      return <OnboardingDocumentsTab />;
    case 'payrollsetup':
      return <PayrollSetupTab />;
    case 'banksetup':
      return <BankSetupTab />;

    default:
      return (
        <Paper sx={{ p: 4, textAlign: 'center' }}>
          <Typography variant="h6" color="text.secondary">
            {TABS.find((tab) => tab.value === currentTab)?.label} settings coming soon
          </Typography>
        </Paper>
      );
  }
};

const renderActivationToggle = (
  isActive: boolean,
  isUpdatingActivation: boolean,
  handleActivationChange: any
) => (
  <Box
    onClick={
      isUpdatingActivation
        ? undefined
        : () =>
            handleActivationChange({
              target: { checked: !isActive },
            } as React.ChangeEvent<HTMLInputElement>)
    }
    sx={{
      display: 'flex',
      width: 160,
      height: 40,
      border: '2px solid',
      borderColor: isActive ? 'success.main' : 'error.main',
      borderRadius: 1,
      overflow: 'hidden',
      cursor: isUpdatingActivation ? 'not-allowed' : 'pointer',
      opacity: isUpdatingActivation ? 0.6 : 1,
      position: 'relative',
    }}
  >
    <Box
      sx={{
        position: 'absolute',
        top: 0,
        left: isActive ? 0 : '50%',
        width: '50%',
        height: '100%',
        backgroundColor: isActive ? 'success.main' : 'error.main',
        transition: 'left 0.2s ease',
      }}
    />
    <Box
      sx={{
        flex: 1,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        color: isActive ? 'white' : 'text.primary',
        fontWeight: 'medium',
        fontSize: '0.875rem',
        zIndex: 1,
      }}
    >
      Activate
    </Box>
    <Box
      sx={{
        flex: 1,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        color: isActive ? 'text.primary' : 'white',
        fontWeight: 'medium',
        fontSize: '0.875rem',
        zIndex: 1,
      }}
    >
      Deactivate
    </Box>
  </Box>
);

const SettingsPage = () => {
  const [currentTab, setCurrentTab] = useState('general');
  const { currentCompany, user } = useAuthContext();
  const isSuperAdmin = user?.user?.super_admin ?? false;
  const currentCompanyId = currentCompany?.id ? Number(currentCompany.id) : undefined;
  const { data: companyResponse } = useGetCompanyQuery(currentCompanyId!, {
    skip: !currentCompanyId,
  });
  const [updateActivation, { isLoading: isUpdatingActivation }] = useUpdateActivationMutation();
  const [isActive, setIsActive] = useState(true);
  const confirm = useBoolean();

  const company = companyResponse?.data?.company;

  useEffect(() => {
    if (company) {
      setIsActive(!company.suspended);
    }
  }, [company]);

  const handleTabChange = (_event: React.SyntheticEvent, newValue: string) => {
    setCurrentTab(newValue);
  };

  const handleActivationChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const newActiveState = event.target.checked;

    if (!newActiveState) {
      confirm.onTrue();
      return;
    }

    await performActivationChange(newActiveState);
  };

  const performActivationChange = async (newActiveState: boolean) => {
    setIsActive(newActiveState);

    if (currentCompanyId) {
      try {
        const result = await updateActivation({
          companyId: Number(currentCompanyId),
          suspended: newActiveState,
        }).unwrap();
        toast.success(result.message);
      } catch (error) {
        console.error('Failed to update company activation:', error);
        toast.error('Failed to update company status');
        setIsActive(!newActiveState);
      }
    }
  };

  const handleConfirmDeactivate = async () => {
    confirm.onFalse();
    await performActivationChange(false);
  };

  const validationSchema = createValidationSchema();

  const methods = useForm({
    defaultValues,
    resolver: zodResolver(validationSchema),
    mode: 'onChange',
  });

  const settingsContent = (
    <Container maxWidth="xl" sx={{ py: { xs: 2, sm: 4 } }}>
      <Stack spacing={4} sx={{ py: 2 }}>
        <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
            <Iconify icon="solar:settings-bold" color={primary.main} width={30} />
            <Typography variant="h3" component="h1">
              Settings
            </Typography>
          </Box>
          {renderActivationToggle(isActive, isUpdatingActivation, handleActivationChange)}
        </Box>

        <Card>
          <Tabs
            value={currentTab}
            onChange={handleTabChange}
            variant="scrollable"
            scrollButtons="auto"
            sx={[
              (theme) => ({
                px: 2.5,
                boxShadow: `inset 0 -2px 0 0 ${varAlpha(theme.vars.palette.grey['500Channel'], 0.08)}`,
              }),
            ]}
          >
            {TABS.map((tab) => (
              <Tab key={tab.value} value={tab.value} label={tab.label} disabled={!isActive} />
            ))}
          </Tabs>

          <Box sx={{ p: 4 }}>{renderTabContentByType(currentTab, isActive, methods)}</Box>
        </Card>
      </Stack>

      <ConfirmDialog
        open={confirm.value}
        onClose={confirm.onFalse}
        title="Deactivate Company"
        content="Are you sure you want to deactivate this company? This will disable access to all features except Reports and Settings."
        maxWidth="sm"
        action={
          <Button variant="contained" color="error" onClick={handleConfirmDeactivate}>
            Deactivate
          </Button>
        }
      />
    </Container>
  );

  if (isSuperAdmin) {
    return settingsContent;
  }

  return <OnboardingGuard needCompanyOnboarded>{settingsContent}</OnboardingGuard>;
};

export default SettingsPage;
