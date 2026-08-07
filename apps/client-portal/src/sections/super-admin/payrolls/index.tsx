import { Box, Alert, Container, Typography } from '@mui/material';

import { useTableParams } from 'src/hooks';
import { useListAllPayrollsQuery } from 'src/pages/admin/payroll/api';

import { SplashScreen } from 'src/components/loading-screen';

import { SuperAdminPayrollTable } from './components';

export const SuperAdminPayrollView = () => {
  const { queryParams, searchValue, handlers, derived } = useTableParams({
    defaultSort: 'period_start',
    defaultDirection: 'desc',
  });

  const { data: payrollRunsApiResponse, isLoading, error } = useListAllPayrollsQuery(queryParams);

  const data = payrollRunsApiResponse?.data || [];
  const pagination = payrollRunsApiResponse?.pagination;

  if (isLoading) {
    return <SplashScreen />;
  }

  if (error) {
    return (
      <Container maxWidth="lg">
        <Alert severity="error" sx={{ mt: 2 }}>
          Failed to load payroll data. Please try again.
        </Alert>
      </Container>
    );
  }

  return (
    <Container maxWidth="xl">
      <Box py={4}>
        <Box mb={3}>
          <Typography variant="h4" gutterBottom sx={{ fontWeight: 700 }}>
            All Payroll Runs
          </Typography>
          <Typography variant="body1" color="text.secondary">
            View and manage payroll runs across all companies
          </Typography>
        </Box>

        <SuperAdminPayrollTable
          data={data}
          isLoading={isLoading}
          searchValue={searchValue}
          onSearchChange={handlers.onSearchChange}
          onStatusChange={handlers.onStatusChange}
          onSort={handlers.onSort}
          onPageChange={handlers.onPageChange}
          onRowsPerPageChange={handlers.onRowsPerPageChange}
          onFilterChange={handlers.onFilterChange}
          statusValue={derived.statusValue}
          sortBy={derived.sortBy}
          derived={derived}
          page={derived.page}
          rowsPerPage={derived.rowsPerPage}
          totalCount={pagination?.total || 0}
        />
      </Box>
    </Container>
  );
};
