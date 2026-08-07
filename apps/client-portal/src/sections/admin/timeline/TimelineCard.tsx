import _ from 'lodash';
import { Icon } from '@iconify/react';

import { Box, Chip, Paper, Button, Tooltip, useTheme, Typography } from '@mui/material';

export interface TimelineStep {
  title: string;
  status: 'completed' | 'in-progress' | 'pending';
  description: string;
  dueDate?: string;
  actionLabel?: string;
  label?: string;
  onboardingLabels?: Array<{
    type: string;
    onboarded: number;
    notOnboarded: number;
  }>;
}

export interface TimelineConfig {
  completedColor: string;
  inProgressColor: string;
  pendingColor: string;
}

interface TimelineCardProps {
  step: TimelineStep;
  index: number;
  isLast: boolean;
  config: TimelineConfig;
  onAction?: (index: number, step: TimelineStep) => void;
}

export const getDefaultConfig = (theme: any): TimelineConfig => ({
  completedColor: theme.palette.primary.main,
  inProgressColor: theme.palette.primary.main,
  pendingColor: theme.palette.grey[500],
});

export const getStatusColor = (status: string, config: TimelineConfig): string => {
  switch (status) {
    case 'completed':
      return config.completedColor;
    case 'in-progress':
      return config.inProgressColor;
    default:
      return config.pendingColor;
  }
};

export const getStatusBgColor = (status: string, config: TimelineConfig, theme: any): string => {
  switch (status) {
    case 'completed':
      return theme.palette.primary.lighter;
    case 'in-progress':
      return theme.palette.primary.lighter;
    default:
      return theme.palette.grey[100];
  }
};

const getStatusIcon = (status: string): string => {
  switch (status) {
    case 'completed':
      return 'material-symbols:check-circle';
    case 'in-progress':
      return 'material-symbols:schedule';
    default:
      return 'material-symbols:radio-button-unchecked';
  }
};

export default function TimelineCard({
  step,
  index,
  isLast,
  config,
  onAction,
}: Readonly<TimelineCardProps>) {
  const theme = useTheme();
  const isCompleted = step.status === 'completed';
  const isInProgress = step.status === 'in-progress';
  const statusColor = getStatusColor(step.status, config);
  const statusIcon = getStatusIcon(step.status);
  const statusLabel = _.startCase(step.status);

  return (
    <Box sx={{ position: 'relative', mb: isLast ? 0 : 6 }}>
      <Paper
        elevation={isInProgress ? 8 : 2}
        sx={{
          p: 4,
          ml: 8,
          backgroundColor: isInProgress
            ? getStatusBgColor('in-progress', config, theme)
            : theme.palette.common.white,
          border: isInProgress
            ? `1px solid ${getStatusColor('in-progress', config)}40`
            : `1px solid ${theme.palette.grey[300]}`,
          '&:hover': {
            boxShadow: theme.shadows[4],
          },
          borderRadius: 3,
          transition: 'all 0.3s ease',
        }}
      >
        <Box
          sx={{
            position: 'absolute',
            left: -32,
            top: '50%',
            transform: 'translateY(-50%)',
            width: 48,
            height: 48,
            borderRadius: '50%',
            backgroundColor: statusColor,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            border: `4px solid ${theme.palette.common.white}`,
            boxShadow: theme.shadows[2],
            zIndex: 2,
          }}
        >
          <Icon icon={statusIcon} style={{ fontSize: 24, color: theme.palette.common.white }} />
        </Box>

        <Box
          sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', mb: 2 }}
        >
          <Box sx={{ flex: 1 }}>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, mb: 1 }}>
              <Typography variant="h5" sx={{ fontWeight: 600, color: theme.palette.text.primary }}>
                {step.title}
              </Typography>
              <Chip
                label={statusLabel}
                size="small"
                sx={{
                  backgroundColor: getStatusBgColor(step.status, config, theme),
                  color: statusColor,
                  fontWeight: 600,
                  border: `1px solid ${statusColor}20`,
                  pointerEvents: 'none',
                  '&:hover': {
                    backgroundColor: theme.palette.warning.lighter,
                  },
                }}
              />
              {step.onboardingLabels && _.size(step.onboardingLabels) > 0 && (
                <Box sx={{ display: 'flex', gap: 1 }}>
                  <Tooltip
                    title={`Onboarded Payees: ${_.map(step.onboardingLabels, (item) => _.startCase(item.type) + ': ' + item.onboarded).join(', ')}`}
                    arrow
                  >
                    <Chip
                      icon={<Icon icon="typcn:tick" style={{ fontSize: 14 }} />}
                      label={_.sumBy(step.onboardingLabels, 'onboarded')}
                      size="small"
                      sx={{
                        backgroundColor: theme.palette.success.lighter,
                        color: theme.palette.success.dark,
                        fontWeight: 600,
                        fontSize: '0.7rem',
                        height: 20,
                        '&:hover': {
                          backgroundColor: theme.palette.success.lighter,
                        },
                      }}
                    />
                  </Tooltip>
                  <Tooltip
                    title={`Not Onboarded Payees: ${_.map(step.onboardingLabels, (item) => _.startCase(item.type) + ': ' + item.notOnboarded).join(', ')}`}
                    arrow
                  >
                    <Chip
                      icon={<Icon icon="material-symbols:hourglass-top" style={{ fontSize: 14 }} />}
                      label={_.sumBy(step.onboardingLabels, 'notOnboarded')}
                      size="small"
                      sx={{
                        backgroundColor: theme.palette.error.lighter,
                        color: theme.palette.error.dark,
                        fontWeight: 600,
                        fontSize: '0.7rem',
                        height: 20,
                        '&:hover': {
                          backgroundColor: theme.palette.error.lighter,
                        },
                      }}
                    />
                  </Tooltip>
                </Box>
              )}
            </Box>

            <Typography
              variant="body1"
              sx={{ color: theme.palette.text.secondary, mb: 2, lineHeight: 1.6 }}
            >
              {step.description}
            </Typography>

            {step.label && (
              <Typography
                variant="body2"
                sx={{
                  color: theme.palette.text.primary,
                  fontWeight: 500,
                  backgroundColor: theme.palette.grey[50],
                  p: 1.5,
                  borderRadius: 1,
                  mb: 1,
                }}
              >
                {step.label}
              </Typography>
            )}

            {step.dueDate && (
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                <Icon
                  icon="material-symbols:schedule"
                  style={{ fontSize: 18, color: theme.palette.text.secondary }}
                />
                <Typography
                  variant="body2"
                  sx={{ color: theme.palette.text.secondary, fontWeight: 500 }}
                >
                  Due: {step.dueDate}
                </Typography>
              </Box>
            )}
          </Box>

          {step.actionLabel && !isCompleted && (
            <Button
              variant={isInProgress ? 'contained' : 'outlined'}
              size="large"
              onClick={() => onAction?.(index, step)}
              sx={{
                ml: 3,
                backgroundColor: isInProgress ? statusColor : 'transparent',
                borderColor: statusColor,
                color: isInProgress ? theme.palette.common.white : statusColor,
                fontWeight: 600,
                px: 4,
                py: 1.5,
                borderRadius: 2,
                '&:hover': {
                  backgroundColor: isInProgress
                    ? config.inProgressColor
                    : getStatusBgColor(step.status, config, theme),
                },
              }}
            >
              {step.actionLabel}
            </Button>
          )}
        </Box>
      </Paper>
    </Box>
  );
}
