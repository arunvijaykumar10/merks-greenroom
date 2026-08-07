import type { CompletionStatus } from 'src/pages/common/companies/types';

import _ from 'lodash';
import { useNavigate } from 'react-router';
import { useMemo, useState, useEffect, useCallback } from 'react';

import { Box, Stack, Drawer, Typography } from '@mui/material';

import { paths } from 'src/routes/paths';

import { useSelector } from 'src/redux/store';
import { useListPayeesQuery } from 'src/pages/admin/payees/api';
import { selectCurrentCompanyId } from 'src/redux/slice/selectors';

import { useAuthContext } from 'src/auth/hooks';

import { TaskFormHeader } from './TaskFormHeader';
import { SignatureForm } from '../forms/signature';
import { CostCodesForm } from '../forms/cost-codes';
import { TaxConfigForm } from '../forms/tax-config';
import { UnionSetupForm } from '../forms/union-setup';
import { BankAccountForm } from '../forms/bank-account';
import { InviteAdminForm } from '../forms/invite-admin';
import { CompanyDetailsForm } from '../forms/company-details';

interface TaskFormProps {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  isCompleted?: boolean;
  reviewStatus?: string;
  status?: CompletionStatus;
  isStageBeforeOnboarding?: boolean;
}

const FORM_MAP = {
  'Complete Company Details': CompanyDetailsForm,
  'Register New Company': CompanyDetailsForm,
  'Link Bank Account': BankAccountForm,
  'Configure Check Signatures': SignatureForm,
  'Set Up Unions': UnionSetupForm,
  'Invite Other Payroll Admins': InviteAdminForm,
  'Customize Your Chart of Accounts': CostCodesForm,
  'Review Tax Parameters': TaxConfigForm,
} as const;

const WIDE_FORMS = new Set(['Configure Check Signatures', 'Review Tax Parameters']);

export const TaskForm = ({
  open,
  onClose,
  title,
  description,
  isCompleted = false,
  reviewStatus = 'draft',
  status = 'not_started',
  isStageBeforeOnboarding = false,
}: TaskFormProps) => {
  const [isEditMode, setIsEditMode] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const navigate = useNavigate();

  const currentCompanyId = useSelector(selectCurrentCompanyId);

  const { currentCompany } = useAuthContext();

  const isCompanyOnboarded = useMemo(() => currentCompany?.onboarded ?? false, [currentCompany]);

  const { data: payeesListData } = useListPayeesQuery(
    { company_id: currentCompanyId },
    { skip: isCompanyOnboarded || !currentCompanyId }
  );

  const payees = useMemo(() => payeesListData?.payees, [payeesListData?.payees]);

  const earliestPayeeId = useMemo(() => _.minBy(payees, 'created_at')?.id, [payees]);

  const onCloseDrawer = useCallback(() => {
    if (isSubmitting) return;
    setIsEditMode(false);
    onClose();
  }, [onClose, isSubmitting]);

  const onEdit = useCallback(() => {
    if (isSubmitting) return;
    setIsEditMode(true);
  }, [isSubmitting]);

  const showEditButton = useMemo(() => {
    if (isStageBeforeOnboarding) {
      return (
        isCompleted && !isEditMode && !['submitted', 'in_review', 'approved'].includes(reviewStatus)
      );
    }
    return isCompleted && !isEditMode;
  }, [isStageBeforeOnboarding, isCompleted, isEditMode, reviewStatus]);

  const drawerWidth = useMemo(() => {
    if (WIDE_FORMS.has(title)) return 750;
    return 500;
  }, [title]);

  useEffect(() => {
    if (open) {
      if (title === 'Onboard People and Organizations') {
        const payeePath = earliestPayeeId
          ? `${paths.company.payees}/${earliestPayeeId}`
          : `${paths.company.payees}/create`;
        localStorage.removeItem('manualOnboardingActiveStep');
        localStorage.removeItem('payeeId');
        onClose();
        navigate(payeePath);
        return;
      }
      setIsEditMode(!isCompleted);
    }
  }, [open, isCompleted, title, onClose, navigate, earliestPayeeId]);

  const renderForm = useCallback(() => {
    const isViewMode = isCompleted && !isEditMode;
    const formProps = {
      onClose: onCloseDrawer,
      isViewMode,
      onSubmittingChange: setIsSubmitting,
    };

    const FormComponent = FORM_MAP[title as keyof typeof FORM_MAP];

    if (title === 'Onboard people and Organizations') return null;
    if (!FormComponent) return <Typography>Task Not Available</Typography>;

    return <FormComponent {...formProps} />;
  }, [title, isCompleted, isEditMode, onCloseDrawer]);

  return (
    <Drawer
      anchor="right"
      open={open}
      onClose={isSubmitting ? undefined : onCloseDrawer}
      sx={{ '& .MuiDrawer-paper': { bgcolor: 'background.neutral' } }}
    >
      <Box
        sx={{
          minHeight: '100%',
          display: 'flex',
          flexDirection: 'column',
          p: { xs: 1, sm: 3 },
          width: {
            xs: '100vw',
            md: drawerWidth,
          },
        }}
      >
        <TaskFormHeader
          title={title}
          description={description}
          showEditButton={showEditButton && !isSubmitting}
          onEdit={onEdit}
          onClose={onCloseDrawer}
          disabled={isSubmitting}
        />

        <Stack spacing={2} direction="column" sx={{ flex: 1 }}>
          {renderForm()}
        </Stack>
      </Box>
    </Drawer>
  );
};
