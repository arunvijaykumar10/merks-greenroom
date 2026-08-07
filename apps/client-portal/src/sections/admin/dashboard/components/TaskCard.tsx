import type { TimelineStep } from 'src/pages/common/companies/types';

import { Box, Card, Stack, Button, Typography, CardContent } from '@mui/material';

import { Label } from 'src/components/label';
import { Iconify } from 'src/components/iconify';

import { getLabelText, getButtonText, getColorByStatus } from '../utils';

export interface TaskProps {
  isSkipped: boolean;
  isAdminsTask: boolean;
  totalInvites: number;
  maxInvites: number;
  reachedMaxMembers: boolean;
  status: string;
  isCompleted: boolean;
}

interface TaskCardProps {
  task: TimelineStep;
  taskProps: TaskProps;
  isDisabled: boolean;
  inviteView?: string;
  onTaskSelect: (taskTitle: string) => void;
  onSkip: (taskTitle: string) => void;
}

export const TaskCard = ({
  task,
  taskProps,
  isDisabled,
  inviteView,
  onTaskSelect,
  onSkip,
}: TaskCardProps) => {
  const {
    isSkipped,
    isAdminsTask,
    totalInvites,
    maxInvites,
    reachedMaxMembers,
    status,
    isCompleted,
  } = taskProps;

  const color = getColorByStatus(status);
  const isOnboardingStep = task.title === 'Onboard People and Organizations';
  const isTaxStep = task.title === 'Review Tax Parameters';

  const canShowSkipButton =
    (task.title === 'Invite Other Payroll Admins' ||
      task.title === 'Customize Your Chart of Accounts') &&
    !(isOnboardingStep && isCompleted) &&
    !isSkipped &&
    !(isAdminsTask && reachedMaxMembers) &&
    !(task.title === 'Customize Your Chart of Accounts' && status === 'completed');

  const showHelperText =
    isTaxStep && isDisabled ? 'FEIN and Address must be completed before tax setup.' : '';

  const labelText = getLabelText(
    isAdminsTask,
    isSkipped,
    status,
    totalInvites,
    maxInvites,
    inviteView
  );

  return (
    <Card variant="outlined" sx={{ borderLeft: `7px solid`, borderLeftColor: `${color}.main` }}>
      <CardContent>
        <Stack
          spacing={3}
          direction="row"
          sx={{ display: 'flex', justifyContent: 'left', alignItems: 'center' }}
        >
          <Typography variant="subtitle1" fontWeight="bold">
            {task.title}
          </Typography>
          <Label color={color}>{labelText}</Label>
        </Stack>

        <Typography variant="body2" color="text.secondary" mt={0.5}>
          {task.description}
        </Typography>

        <Stack direction="column" spacing={2} mt={2}>
          <Stack direction="row" spacing={1}>
            {!(isOnboardingStep && isCompleted) &&
              !isSkipped &&
              !(isAdminsTask && reachedMaxMembers) && (
                <Box>
                  <Button
                    variant="outlined"
                    onClick={() => onTaskSelect(task.title)}
                    color={color}
                    disabled={isDisabled || (isOnboardingStep && isCompleted)}
                  >
                    {getButtonText(isCompleted, status, isOnboardingStep)}
                  </Button>
                </Box>
              )}
            {canShowSkipButton && (
              <Box>
                <Button
                  variant="text"
                  onClick={() => onSkip(task.title)}
                  color="inherit"
                  disabled={isDisabled || (isOnboardingStep && isCompleted)}
                  sx={{
                    color: 'text.secondary',
                    '&:hover': {
                      backgroundColor: 'transparent',
                      color: 'text.primary',
                    },
                  }}
                >
                  Skip
                  <Iconify icon="ix:skip" />
                </Button>
              </Box>
            )}
          </Stack>
          {showHelperText ? (
            <Typography variant="caption" color="error" mt={0.5}>
              {showHelperText}
            </Typography>
          ) : null}
        </Stack>
      </CardContent>
    </Card>
  );
};
