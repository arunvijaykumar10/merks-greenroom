import { Chip, Stack, Tooltip, Typography } from '@mui/material';

import { Iconify } from 'src/components/iconify';

interface OnboardingStatusChipProps {
  onboarded?: boolean;
  onboardingStatusDetails?: string[];
}

export const OnboardingStatusChip = ({
  onboarded,
  onboardingStatusDetails,
}: OnboardingStatusChipProps) => (
  <Tooltip
    title={
      !onboarded && onboardingStatusDetails?.length ? (
        <Stack spacing={0.5}>
          {onboardingStatusDetails.map((detail) => (
            <Typography key={detail} variant="body2">
              • {detail}
            </Typography>
          ))}
        </Stack>
      ) : (
        ''
      )
    }
    placement="top"
    arrow
  >
    <Chip
      icon={<Iconify icon={onboarded ? 'eva:checkmark-fill' : 'solar:close-circle-bold'} />}
      label={onboarded ? 'Onboarded' : 'Not onboarded'}
      size="small"
      color={onboarded ? 'success' : 'error'}
      variant="filled"
      sx={{ cursor: 'pointer' }}
    />
  </Tooltip>
);
