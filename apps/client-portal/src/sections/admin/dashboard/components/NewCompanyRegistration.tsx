import { Card, Stack, Button, Typography, CardContent } from '@mui/material';

import { Label } from 'src/components/label';

import { TaskForm } from './';

interface NewCompanyRegistrationProps {
  selectedTask: string | null;
  reviewStatus: string;
  onTaskSelect: (taskTitle: string) => void;
  onTaskClose: () => void;
}

export const NewCompanyRegistration = ({
  selectedTask,
  reviewStatus,
  onTaskSelect,
  onTaskClose,
}: NewCompanyRegistrationProps) => (
  <>
    <Stack spacing={2}>
      <Card variant="outlined" sx={{ borderLeft: `7px solid`, borderLeftColor: 'error.main' }}>
        <CardContent>
          <Stack
            spacing={3}
            direction="row"
            sx={{ display: 'flex', justifyContent: 'left', alignItems: 'center' }}
          >
            <Typography variant="subtitle1" fontWeight="bold">
              Register Your Company
            </Typography>
            <Label color="error">Required</Label>
          </Stack>

          <Typography variant="body2" color="text.secondary" mt={0.5}>
            Complete your company registration to access all features and start managing your
            payroll.
          </Typography>

          <Stack direction="row" spacing={2} mt={2}>
            <Button
              variant="outlined"
              onClick={() => onTaskSelect('Register New Company')}
              color="error"
            >
              Register
            </Button>
          </Stack>
        </CardContent>
      </Card>
    </Stack>

    <TaskForm
      open={selectedTask === 'Register New Company'}
      onClose={onTaskClose}
      title="Register New Company"
      description="Complete your company registration to continue"
      status="not_started"
      reviewStatus={reviewStatus}
      isStageBeforeOnboarding
    />
  </>
);
