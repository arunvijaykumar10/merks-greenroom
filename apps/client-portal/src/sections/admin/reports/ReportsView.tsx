import { useState } from 'react';

import { Box, Card, Grid, Stack, Avatar, Button, Container, Typography } from '@mui/material';

import { Iconify, type IconifyName } from 'src/components/iconify';

import PayrollView from './PayrollView';
import CompanyTaxesTab from './CompanyTaxesTab';
import GenerateReportView from './GenerateReportView';

// ----------------------------------------------------------------------

type ReportType =
  | 'main'
  | 'payroll-register'
  | 'payee-pay-stubs'
  | 'checks-register'
  | 'union-reports-register'
  | 'company-taxes';

interface ReportCard {
  id: ReportType;
  title: string;
  category: string;
  description: string;
  icon: IconifyName;
  color: 'primary' | 'secondary' | 'success' | 'warning' | 'error' | 'info';
}

const REPORT_CARDS: ReportCard[] = [
  {
    id: 'payroll-register',
    title: 'Payroll Register',
    category: 'Payroll',
    description:
      'List of payrolls for the company with clickable entries showing payroll details, searchable and filterable by payee demographics.',
    icon: 'solar:list-bold' as const,
    color: 'secondary',
  },
  {
    id: 'payee-pay-stubs',
    title: 'Payee Pay Stubs',
    category: 'Payroll',
    description:
      'Print single payroll payee pay stubs including agents, managers, and child trusts with detailed layout.',
    icon: 'solar:bill-list-bold' as const,
    color: 'warning',
  },
  {
    id: 'union-reports-register',
    title: 'Union Reports Register',
    category: 'Union',
    description:
      'Union reports for each payroll with detailed breakdown by performer categories, AEA names, salaries, and deductions.',
    icon: 'solar:users-group-rounded-bold' as const,
    color: 'info',
  },
  {
    id: 'company-taxes',
    title: 'Company Taxes',
    category: 'Tax',
    description:
      'All company tax reports filed to IRS and states, filterable by year, type (Federal/State), and period (Quarterly/Yearly).',
    icon: 'solar:file-text-bold' as const,
    color: 'success',
  },
];

export default function ReportsView() {
  const [currentView, setCurrentView] = useState<ReportType>('main');
  const [selectedDateRange, setSelectedDateRange] = useState<{
    startDate: Date;
    endDate: Date;
    reportId: string;
    csvReportId?: string;
    reportName?: string;
  } | null>(null);

  const handleReportSelect = (reportType: ReportType) => {
    setCurrentView(reportType);
  };

  const handleGenerateReports = (
    startDate: Date,
    endDate: Date,
    reportId: string,
    csvReportId: string,
    reportName?: string
  ) => {
    if (reportId) {
      setSelectedDateRange({
        startDate,
        endDate,
        reportId,
        csvReportId,
        reportName: reportName || '',
      });
    }
  };

  const handleBackToMain = () => {
    setCurrentView('main');
    setSelectedDateRange(null);
  };

  const getReportTitle = () => {
    const report = REPORT_CARDS.find((r) => r.id === currentView);
    return report ? report.title : 'Reports';
  };

  const renderReportCard = (report: ReportCard) => (
    <Grid item xs={12} md={6} lg={4} key={report.id}>
      <Card
        sx={{
          p: 3,
          height: '100%',
          cursor: 'pointer',
          transition: 'all 0.2s',
          '&:hover': {
            transform: 'translateY(-4px)',
            boxShadow: (theme) => theme.shadows[8],
          },
        }}
        onClick={() => handleReportSelect(report.id)}
      >
        <Stack spacing={2} height="100%">
          <Stack direction="row" alignItems="center" spacing={2}>
            <Avatar
              sx={{
                bgcolor: (theme) => theme.palette[report.color].main,
                width: 48,
                height: 48,
              }}
            >
              <Iconify icon={report.icon} width={24} />
            </Avatar>
            <Box>
              <Typography variant="h6" component="h3">
                {report.title}
              </Typography>
            </Box>
          </Stack>
          <Typography variant="body2" color="text.secondary" sx={{ flexGrow: 1 }}>
            {report.description}
          </Typography>
          <Stack direction="row" spacing={1}>
            <Button
              variant="outlined"
              size="small"
              color="primary"
              endIcon={<Iconify icon={'eva:arrow-ios-forward-fill' as const} />}
              onClick={(e) => {
                e.stopPropagation();
                handleReportSelect(report.id);
              }}
            >
              Generate Report
            </Button>
          </Stack>
        </Stack>
      </Card>
    </Grid>
  );

  const renderMainView = () => {
    const reportsByCategory = REPORT_CARDS.reduce(
      (acc, report) => {
        if (!acc[report.category]) acc[report.category] = [];
        acc[report.category].push(report);
        return acc;
      },
      {} as Record<string, ReportCard[]>
    );

    return (
      <Stack spacing={4}>
        <Box>
          <Typography variant="body1" color="text.secondary" sx={{ mb: 3 }}>
            Select a report type to generate comprehensive reports. All reports are exportable to
            PDF and CSV.
          </Typography>
        </Box>

        {Object.entries(reportsByCategory).map(([category, reports]) => (
          <Box key={category}>
            <Typography variant="h5" sx={{ mb: 2, color: 'primary.main' }}>
              {category} Reports
            </Typography>
            <Grid container spacing={3}>
              {reports.map(renderReportCard)}
            </Grid>
          </Box>
        ))}
      </Stack>
    );
  };

  const renderReportView = () => {
    switch (currentView) {
      case 'payroll-register':
      case 'payee-pay-stubs':
      case 'union-reports-register':
        return selectedDateRange ? (
          <PayrollView
            dateRange={selectedDateRange}
            onBack={() => {
              setSelectedDateRange(null);
            }}
          />
        ) : (
          <GenerateReportView reportType={currentView} onGenerateReports={handleGenerateReports} />
        );
      case 'company-taxes':
        return <CompanyTaxesTab onBack={handleBackToMain} />;
      default:
        return renderMainView();
    }
  };

  return (
    <Container maxWidth="xl" sx={{ py: 4 }}>
      <Box sx={{ mb: 4 }}>
        <Stack direction="row" alignItems="center" justifyContent="space-between" mb={3}>
          <Box>
            <Stack direction="row" alignItems="center" spacing={2}>
              <Avatar sx={{ bgcolor: 'primary.main', width: 48, height: 48 }}>
                <Iconify icon={'solar:chart-square-outline' as const} width={24} />
              </Avatar>
              <Box>
                <Typography variant="h3" component="h1">
                  {getReportTitle()}
                </Typography>
                {currentView !== 'main' && (
                  <Button
                    variant="text"
                    startIcon={<Iconify icon={'eva:arrow-ios-back-fill' as const} />}
                    onClick={handleBackToMain}
                    sx={{ mt: 1, p: 0 }}
                  >
                    Back to Reports
                  </Button>
                )}
              </Box>
            </Stack>
          </Box>
        </Stack>
      </Box>
      {renderReportView()}
    </Container>
  );
}
