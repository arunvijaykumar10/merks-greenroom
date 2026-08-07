import { Box, Card, Button, Container, Typography } from '@mui/material';

import { paths } from 'src/routes/paths';
import { useRouter } from 'src/routes/hooks';

import { Iconify } from 'src/components/iconify';

interface ErrorStateProps {
  isError?: boolean;
}

export const PayrollSuccessErrorState = ({ isError = false }: ErrorStateProps) => {
  const router = useRouter();

  const isNoData = !isError;
  const errorMessage = isNoData ? 'No payroll data available' : 'Failed to load payroll summary';

  return (
    <Container maxWidth="xl">
      <Card sx={{ p: { xs: 3, sm: 4, md: 6 }, textAlign: 'center', bgcolor: '#f8f9fa' }}>
        <Box sx={{ mb: 3 }}>
          <Iconify
            icon={isNoData ? 'solar:file-text-bold' : 'solar:danger-triangle-bold'}
            width={64}
            sx={{ color: isNoData ? 'text.secondary' : 'error.main' }}
          />
        </Box>
        <Typography variant="h6" sx={{ mb: 1, color: isNoData ? 'text.secondary' : 'error.main' }}>
          {errorMessage}
        </Typography>
        <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
          {isNoData
            ? 'The payroll summary could not be found or has not been generated yet.'
            : 'There was an error loading the payroll data. Please try again.'}
        </Typography>
        <Button
          variant="contained"
          onClick={() => router.push(paths.company.payroll)}
          startIcon={<Iconify icon="eva:arrow-ios-back-fill" />}
        >
          Return to Payroll
        </Button>
      </Card>
    </Container>
  );
};
