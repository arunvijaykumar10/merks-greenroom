import { useMemo, useState } from 'react';

import { alpha } from '@mui/material/styles';
import { Box, Chip, Alert, Stack, Button, Typography } from '@mui/material';

import { toast } from 'src/components/snackbar';
import { Iconify } from 'src/components/iconify';

import { useAuthContext } from 'src/auth/hooks';

interface UnionTransitionBannerProps {
  sectionType: 'union' | 'pay_rate' | 'increment';
  isAcknowledged: boolean;
  onAcknowledge: (type: 'union' | 'pay_rate' | 'increment') => Promise<void>;
  onUpdate?: () => void;
  isUnionAcknowledged?: boolean;
  hasJobTitleChanged?: boolean;
  currentHasNoJobTitle?: boolean;
  currentUnionConfig?: any;
}

export const UnionTransitionBanner = ({
  sectionType,
  isAcknowledged,
  onAcknowledge,
  onUpdate,
  isUnionAcknowledged = false,
  hasJobTitleChanged = false,
  currentHasNoJobTitle = false,
  currentUnionConfig,
}: UnionTransitionBannerProps) => {
  const [isLoading, setIsLoading] = useState(false);
  const { currentCompany } = useAuthContext();

  const shouldHideContinueOption = useMemo(() => {
    if (!currentCompany || !currentUnionConfig) return false;

    const companyIsNonUnion = currentCompany?.union_configs?.[0]?.union_type === 'non-union';
    const payeeIsUnion = currentUnionConfig.is_union_member;

    return companyIsNonUnion && payeeIsUnion;
  }, [currentCompany, currentUnionConfig]);
  if (isAcknowledged) return null;

  const getSectionLabel = () => {
    switch (sectionType) {
      case 'union':
        return 'Union Details';
      case 'pay_rate':
        return 'Pay Rates';
      case 'increment':
        return 'Increments';
      default:
        return 'Configuration';
    }
  };

  const getAlertMessage = () => {
    const showContinueButton =
      !hasJobTitleChanged && !shouldHideContinueOption && sectionType === 'union';

    if (hasJobTitleChanged) {
      return `Union configuration and job title have changed. You need to add new ${getSectionLabel().toLowerCase()} configuration.`;
    }

    if (showContinueButton) {
      return `Do you want to continue with existing ${getSectionLabel().toLowerCase()} or add new configuration?`;
    }

    return `Add new ${getSectionLabel().toLowerCase()} configuration.`;
  };

  const handleAcknowledge = async () => {
    try {
      setIsLoading(true);
      await onAcknowledge(sectionType);
      toast.success(`${getSectionLabel()} acknowledged`);
    } catch {
      toast.error(`Failed to acknowledge ${getSectionLabel()}`);
    } finally {
      setIsLoading(false);
    }
  };

  const handleUpdate = () => {
    onUpdate?.();
  };

  if (!isUnionAcknowledged && sectionType !== 'union') {
    return (
      <Alert
        severity="warning"
        sx={{
          mb: 2,
          '& .MuiAlert-message': { width: '100%' },
        }}
        icon={<Iconify icon="solar:shield-warning-bold" width={20} />}
      >
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
          <Iconify icon="solar:users-group-rounded-bold" width={16} />
          <Typography variant="body2" sx={{ fontWeight: 500 }}>
            Acknowledge the Union Details before configuring {getSectionLabel()}.
          </Typography>
        </Box>
      </Alert>
    );
  }

  if (currentHasNoJobTitle && (sectionType === 'pay_rate' || sectionType === 'increment')) {
    return (
      <Alert
        severity="info"
        sx={{
          mb: 2,
          '& .MuiAlert-message': { width: '100%' },
        }}
        icon={<Iconify icon="solar:info-circle-bold" width={20} />}
      >
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
          <Iconify icon="solar:case-minimalistic-bold" width={16} />
          <Typography variant="body2" sx={{ fontWeight: 500 }}>
            Please select a job title in Union Details before configuring {getSectionLabel()}.
          </Typography>
        </Box>
      </Alert>
    );
  }

  return (
    <Alert
      severity={hasJobTitleChanged ? 'error' : 'warning'}
      sx={{
        mb: 2,
        '& .MuiAlert-message': { width: '100%' },
        ...(hasJobTitleChanged && {
          bgcolor: (theme) => alpha(theme.palette.error.main, 0.08),
          '& .MuiAlert-icon': {
            color: 'error.dark',
          },
        }),
      }}
    >
      <Stack spacing={2}>
        <Box sx={{ display: 'flex', alignItems: 'flex-start', gap: 1.5 }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, flex: 1 }}>
            <Box>
              <Typography variant="body2" sx={{ fontWeight: 600, mb: 0.5 }}>
                {hasJobTitleChanged ? 'Configuration Update Required' : 'Choose Your Action'}
              </Typography>
              <Typography variant="body2" color="text.secondary">
                {getAlertMessage()}
              </Typography>
            </Box>
          </Box>
          {hasJobTitleChanged && (
            <Chip
              label="Action Required"
              size="small"
              color="error"
              variant="outlined"
              sx={{ fontWeight: 500 }}
            />
          )}
        </Box>

        <Stack direction="row" spacing={1.5} sx={{ pt: 0.5 }}>
          {!hasJobTitleChanged && !shouldHideContinueOption && (
            <Button
              size="small"
              variant="outlined"
              onClick={handleAcknowledge}
              disabled={isLoading}
              startIcon={<Iconify icon="solar:check-circle-bold" width={16} />}
              sx={{ minWidth: 140 }}
            >
              Continue Existing
            </Button>
          )}
          <Button
            size="small"
            variant="contained"
            onClick={handleUpdate}
            disabled={isLoading}
            startIcon={<Iconify icon="solar:add-circle-bold" width={16} />}
            sx={{ minWidth: 140 }}
          >
            Add New Config
          </Button>
        </Stack>
      </Stack>
    </Alert>
  );
};
