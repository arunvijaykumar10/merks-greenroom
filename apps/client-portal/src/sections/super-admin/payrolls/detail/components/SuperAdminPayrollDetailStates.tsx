import {
  Box,
  Card,
  Stack,
  alpha,
  Button,
  Container,
  Typography,
  CardContent,
  CircularProgress,
} from '@mui/material';

import { useRouter } from 'src/routes/hooks/use-router';

import { Iconify } from 'src/components/iconify';

interface SuperAdminPayrollDetailStatesProps {
  isLoading?: boolean;
  hasError?: boolean;
  hasData?: boolean;
}

export function SuperAdminPayrollDetailStates({
  isLoading,
  hasError,
  hasData,
}: Readonly<SuperAdminPayrollDetailStatesProps>) {
  const router = useRouter();

  if (isLoading) {
    return (
      <Container maxWidth="xl">
        <Card sx={{ borderRadius: 3, boxShadow: 3, bgcolor: alpha('#919EAB', 0.02) }}>
          <CardContent>
            <Box display="flex" flexDirection="column" alignItems="center" py={8}>
              <Box
                sx={{
                  position: 'relative',
                  display: 'inline-flex',
                  mb: 3,
                }}
              >
                <CircularProgress size={64} thickness={4} sx={{ color: 'primary.main' }} />
                <Box
                  sx={{
                    top: 0,
                    left: 0,
                    bottom: 0,
                    right: 0,
                    position: 'absolute',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <Iconify icon="solar:list-bold" width={24} color="primary.main" />
                </Box>
              </Box>
              <Typography variant="h5" sx={{ fontWeight: 600, mb: 1 }}>
                Loading Payroll Details
              </Typography>
              <Typography variant="body1" color="text.secondary">
                Please wait while we fetch the payroll information...
              </Typography>
            </Box>
          </CardContent>
        </Card>
      </Container>
    );
  }

  if (hasError) {
    return (
      <Container maxWidth="xl">
        <Card sx={{ borderRadius: 3, boxShadow: 3, bgcolor: alpha('#FF5630', 0.02) }}>
          <CardContent>
            <Box display="flex" flexDirection="column" alignItems="center" py={8}>
              <Box
                sx={{
                  width: 80,
                  height: 80,
                  borderRadius: '50%',
                  bgcolor: alpha('#FF5630', 0.1),
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  mb: 3,
                }}
              >
                <Iconify icon="solar:danger-triangle-bold" width={40} color="error.main" />
              </Box>
              <Typography variant="h5" sx={{ fontWeight: 600, mb: 1 }} color="error">
                Failed to Load Payroll
              </Typography>
              <Typography
                variant="body1"
                color="text.secondary"
                sx={{ mb: 3, textAlign: 'center' }}
              >
                We encountered an error while loading the payroll details.
                <br />
                Please try again or contact support if the issue persists.
              </Typography>
              <Stack direction="row" spacing={2}>
                <Button
                  variant="outlined"
                  onClick={() => router.refresh()}
                  startIcon={<Iconify icon="solar:restart-bold" />}
                >
                  Retry
                </Button>
                <Button
                  variant="contained"
                  onClick={() => router.push('/payrolls')}
                  startIcon={<Iconify icon="eva:arrow-ios-back-fill" />}
                >
                  Back to Payrolls
                </Button>
              </Stack>
            </Box>
          </CardContent>
        </Card>
      </Container>
    );
  }

  if (!hasData) {
    return (
      <Container maxWidth="xl">
        <Card sx={{ borderRadius: 3, boxShadow: 3, bgcolor: alpha('#919EAB', 0.02) }}>
          <CardContent>
            <Box display="flex" flexDirection="column" alignItems="center" py={8}>
              <Box
                sx={{
                  width: 80,
                  height: 80,
                  borderRadius: '50%',
                  bgcolor: alpha('#919EAB', 0.1),
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  mb: 3,
                }}
              >
                <Iconify icon="solar:list-bold" width={40} color="text.disabled" />
              </Box>
              <Typography variant="h5" sx={{ fontWeight: 600, mb: 1 }} color="text.secondary">
                No Payroll Data Found
              </Typography>
              <Typography
                variant="body1"
                color="text.secondary"
                sx={{ mb: 3, textAlign: 'center' }}
              >
                The requested payroll run could not be found or may have been removed.
                <br />
                Please check the payroll ID and try again.
              </Typography>
              <Button
                variant="contained"
                onClick={() => router.push('/payrolls')}
                startIcon={<Iconify icon="eva:arrow-ios-back-fill" />}
                sx={{ borderRadius: 2, fontWeight: 600 }}
              >
                Back to Payrolls
              </Button>
            </Box>
          </CardContent>
        </Card>
      </Container>
    );
  }

  return null;
}
