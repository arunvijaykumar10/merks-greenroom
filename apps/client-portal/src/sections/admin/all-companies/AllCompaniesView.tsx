import dayjs from 'dayjs';
import { useEffect } from 'react';

import { Box, Card, Chip, Stack, Select, MenuItem, Typography, FormControl } from '@mui/material';

import { useListCompaniesQuery } from 'src/pages/common/companies/api';
import {
  useAllPayeesQuery,
  useAllAuditLogsQuery,
  useAllCompaniesReportsQuery,
  useAllCompaniesPayrollsQuery,
} from 'src/pages/common/api';

const chartData = [
  { month: 'Jan', amount: 58000 },
  { month: 'Feb', amount: 62000 },
  { month: 'Mar', amount: 67000 },
  { month: 'Apr', amount: 61000 },
  { month: 'May', amount: 69000 },
  { month: 'Jun', amount: 65000 },
];

export const AllCompaniesView = () => {
  const { data: companiesData, refetch: refetchCompanies } = useListCompaniesQuery({});
  const { data: payeesData, refetch: refetchPayees } = useAllPayeesQuery();
  const { data: auditLogsData, refetch: refetchAuditLogs } = useAllAuditLogsQuery();
  const { data: reportsData, refetch: refetchReports } = useAllCompaniesReportsQuery();
  const { data: payrollsData, refetch: refetchPayrolls } = useAllCompaniesPayrollsQuery();

  useEffect(() => {
    refetchCompanies();
    refetchPayees();
    refetchAuditLogs();
    refetchReports();
    refetchPayrolls();
  }, [refetchCompanies, refetchPayees, refetchAuditLogs, refetchReports, refetchPayrolls]);
  const companyCount = companiesData?.companies?.length || 0;
  const payeesCount = payeesData?.data?.length || 0;
  const recentActivities =
    auditLogsData?.data?.slice(0, 5).map((log) => ({
      event: log.activity_message,
      date: dayjs(log.created_at).format('YYYY-MM-DD'),
      status: 'Success',
    })) || [];
  const totalReportsCount =
    reportsData?.companies?.reduce((sum, company) => sum + company.reports_count, 0) || 0;
  const totalPendingPayrolls =
    payrollsData?.companies?.reduce((sum, company) => sum + company.pending_payrolls_count, 0) || 0;

  const dashboardCards = [
    {
      title: `${companyCount} ${companyCount === 1 ? 'Company' : 'Companies'}`,
      subtitle: 'Active Companies',
      color: 'info.main',
    },
    {
      title: `${payeesCount} ${payeesCount === 1 ? 'Payee' : 'Payees'}`,
      subtitle: 'Total Workers',
      color: 'success.main',
    },
    {
      title: `${totalPendingPayrolls} ${totalPendingPayrolls === 1 ? 'Payroll' : 'Payrolls'}`,
      subtitle: 'Pending Approvals',
      color: 'error.main',
    },
    {
      title: `${totalReportsCount} ${totalReportsCount === 1 ? 'Report' : 'Reports'}`,
      subtitle: 'Total Reports',
      color: 'warning.main',
    },
  ];

  return (
    <Stack sx={{ bgcolor: 'background.default', p: { xs: 2, md: 4 }, gap: 4 }}>
      <Typography variant="h4" fontWeight="bold">
        Dashboard
      </Typography>

      <Box
        sx={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
          gap: 2,
        }}
      >
        {dashboardCards.map((card, index) => (
          <Card
            key={card.title + index}
            sx={{
              p: 2,
              cursor: card.title === '3 Companies' ? 'pointer' : 'default',
              transition: 'transform 0.2s, box-shadow 0.2s',
              '&:hover': { transform: 'translateY(-4px)', boxShadow: 4 },
            }}
          >
            <Typography variant="h4" sx={{ color: card.color, fontWeight: 'bold' }}>
              {card.title}
            </Typography>
            <Typography variant="body2" color="text.secondary">
              {card.subtitle}
            </Typography>
          </Card>
        ))}
      </Box>

      <Box
        sx={{
          display: 'flex',
          flexDirection: { xs: 'column', md: 'row' },
          gap: 3,
        }}
      >
        <Card sx={{ flex: 1, p: 2 }}>
          <Typography
            variant="h6"
            sx={{ mb: 2, borderBottom: '1px solid', borderColor: 'divider', pb: 1 }}
          >
            Recent Activity
          </Typography>
          <Stack spacing={2} sx={{ maxHeight: 300, overflow: 'auto', pr: 1 }}>
            {recentActivities.length > 0 ? (
              recentActivities.map((activity, index) => (
                <Box
                  key={activity.event + index}
                  sx={{
                    p: 2,
                    bgcolor: 'grey.50',
                    borderRadius: 1,
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 1,
                  }}
                >
                  <Typography variant="body2">{activity.event}</Typography>
                  <Stack direction="row" spacing={1}>
                    <Chip label={activity.date} size="small" variant="outlined" />
                  </Stack>
                </Box>
              ))
            ) : (
              <Typography
                variant="body2"
                color="text.secondary"
                sx={{ textAlign: 'center', py: 2 }}
              >
                No recent activities
              </Typography>
            )}
          </Stack>
        </Card>

        <Card sx={{ flex: 1, p: 2 }}>
          <Stack
            direction="row"
            justifyContent="space-between"
            alignItems="center"
            sx={{ mb: 2, borderBottom: '1px solid', borderColor: 'divider', pb: 1 }}
          >
            <Typography variant="h6">Average Payroll Expenses</Typography>
            <FormControl size="small">
              <Select value="2024" displayEmpty>
                <MenuItem value="2024">January, 2024 – December, 2024</MenuItem>
              </Select>
            </FormControl>
          </Stack>

          <Box sx={{ mb: 2 }}>
            <Typography variant="h4" fontWeight="bold">
              $64,236.00
            </Typography>
            <Typography variant="body2" sx={{ color: 'success.main' }}>
              +12% from last period
            </Typography>
          </Box>

          <Box
            sx={{
              height: 250,
              display: 'flex',
              alignItems: 'end',
              gap: 1.5,
              px: 1,
            }}
          >
            {chartData.map((data, index) => (
              <Stack key={data.month + index} alignItems="center" sx={{ flex: 1 }}>
                <Box
                  sx={{
                    width: '100%',
                    height: `${(data.amount / 70000) * 200}px`,
                    bgcolor: 'primary.main',
                    borderRadius: '4px 4px 0 0',
                    transition: 'background 0.3s',
                  }}
                />
                <Typography variant="caption">{data.month}</Typography>
              </Stack>
            ))}
          </Box>
        </Card>
      </Box>
    </Stack>
  );
};
