import { useMemo, useState, useEffect } from 'react';

import {
  Box,
  Card,
  Alert,
  Avatar,
  useTheme,
  Container,
  CardHeader,
  Typography,
  IconButton,
  CardContent,
  LinearProgress,
} from '@mui/material';

import { fDate } from 'src/utils/format-time';

import { useSelector } from 'src/redux/store';
import { selectCurrentCompanyId } from 'src/redux/slice/selectors';
import { useGetTimelineQuery } from 'src/pages/common/companies/api';

import { Iconify } from 'src/components/iconify';
import { SplashScreen } from 'src/components/loading-screen';

import TimelineView from 'src/sections/admin/timeline/TimelineView';

import { useAuthContext } from 'src/auth/hooks';

import { TaskList } from './components';
import { calculateProgress, createDynamicTasks } from './utils';

interface CompanyDashboardProps {
  isNewCompany: boolean;
}

export const CompanyDashboardView = ({ isNewCompany }: CompanyDashboardProps) => {
  const { user, loading, currentCompany } = useAuthContext();
  const theme = useTheme();
  const currentCompanyId = useSelector(selectCurrentCompanyId);
  const { data: timelineData, isLoading: timelineLoading } = useGetTimelineQuery(currentCompanyId, {
    skip: !currentCompanyId,
  });

  const [showAlert, setShowAlert] = useState(true);

  useEffect(() => {
    if (!showAlert) return undefined;

    const timer = setTimeout(() => {
      setShowAlert(false);
    }, 10000);

    return () => {
      clearTimeout(timer);
    };
  }, [showAlert]);

  const dynamicTasks = useMemo(
    () => createDynamicTasks(timelineData?.steps),
    [timelineData?.steps]
  );

  const completionProgress = useMemo(
    () =>
      calculateProgress(
        timelineData?.steps,
        currentCompany?.filing_authorized,
        currentCompany?.bank_authorized
      ),
    [timelineData, currentCompany?.filing_authorized, currentCompany?.bank_authorized]
  );

  const projectStartDate = currentCompany?.payroll_config?.start_date;

  const shouldShowTimeline = useMemo(
    () => timelineData?.onboarded && !isNewCompany,
    [timelineData?.onboarded, isNewCompany]
  );

  const shouldShowBanner = useMemo(() => {
    if (!projectStartDate) return false;
    const startDate = new Date(projectStartDate);
    const today = new Date();
    const threeDaysBefore = new Date(startDate);
    threeDaysBefore.setDate(startDate.getDate() - 3);
    return today >= threeDaysBefore;
  }, [projectStartDate]);

  if (loading || timelineLoading) {
    return (
      <Container maxWidth="xl" sx={{ mt: 4, mb: 4 }}>
        <SplashScreen />
      </Container>
    );
  }

  if (shouldShowTimeline) {
    return <TimelineView companyId={currentCompanyId} />;
  }

  return (
    <Container maxWidth="xl" sx={{ mt: 6, mb: 6 }}>
      {showAlert && shouldShowBanner && (
        <Alert
          severity="warning"
          action={
            <IconButton size="small" onClick={() => setShowAlert(false)}>
              <Iconify icon="solar:close-circle-bold" />
            </IconButton>
          }
          sx={{
            mb: 2,
            '&::after': {
              content: '""',
              position: 'absolute',
              bottom: 0,
              left: 0,
              height: '3px',
              width: '100%',
              bgcolor: 'warning.main',
              animation: 'shrink 10s linear forwards',
            },
            '@keyframes shrink': {
              from: { width: '100%' },
              to: { width: '0%' },
            },
            position: 'relative',
            overflow: 'hidden',
          }}
        >
          <Typography variant="subtitle2" gutterBottom>
            The Project Start Date expired on {fDate(projectStartDate)}.
          </Typography>
          <Typography variant="body2">
            Complete company onboarding to proceed with future payroll.
          </Typography>
        </Alert>
      )}
      <Card>
        <CardHeader
          avatar={
            <Avatar
              sx={{
                bgcolor: theme.palette.primary.main,
                color: theme.palette.primary.contrastText,
              }}
            >
              {user?.user?.full_name?.[0] || 'U'}
            </Avatar>
          }
          title={
            <Typography variant="h5" fontWeight="bold" data-testid="greeting-card">
              Hi, {user?.user?.full_name || 'User'}!
            </Typography>
          }
          subheader={
            isNewCompany ? (
              <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
                Register to continue with the next steps.
              </Typography>
            ) : (
              <>
                <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
                  You have some tasks that need your attention.
                </Typography>
                <Box sx={{ mt: 1 }}>
                  <LinearProgress
                    variant="determinate"
                    value={completionProgress}
                    sx={{ height: 8, borderRadius: 5, color: theme.palette.primary.main }}
                  />
                  <Box sx={{ display: 'flex', justifyContent: 'flex-end', mt: 0.5 }}>
                    <Typography variant="caption" color="text.secondary">
                      {completionProgress}% completed
                    </Typography>
                  </Box>
                </Box>
              </>
            )
          }
          sx={{
            p: 3,
            backgroundColor: theme.palette.grey[50],
            borderBottom: `1px solid ${theme.palette.divider}`,
          }}
        />
        <CardContent sx={{ p: 3 }}>
          <TaskList tasks={dynamicTasks} completionProgress={completionProgress} />
        </CardContent>
      </Card>
    </Container>
  );
};
