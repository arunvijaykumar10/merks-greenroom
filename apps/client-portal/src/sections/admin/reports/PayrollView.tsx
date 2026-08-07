import { toast } from 'sonner';
import { useState } from 'react';

import { Box, Tab, Card, Menu, Tabs, Stack, Button, MenuItem, Typography } from '@mui/material';

import { useSelector } from 'src/redux/store';
import {
  useExportPdfReportMutation,
  useExportCsvReportMutation,
} from 'src/pages/admin/reports/api';

import { Form } from 'src/components/hook-form';
import { Iconify } from 'src/components/iconify';

import UnionReportsTab from './UnionReportsTab';
import { downloadBlob } from './utils/CSVExport';
import { exportReportPDF } from './utils/PDFExport';
import CompanySummaryTab from './CompanySummaryTab';
import { useDateRangeForm } from './hooks/useDateRangeForm';
import PayeeReportsTabEnhanced from './PayeeReportsTabEnhanced';

// ----------------------------------------------------------------------

interface PayrollViewProps {
  readonly dateRange?: {
    readonly startDate: Date;
    readonly endDate: Date;
    readonly reportId: string;
    readonly csvReportId?: string;
    readonly reportName?: string;
  };
  readonly onBack?: () => void;
}

export default function PayrollView({ dateRange, onBack }: Readonly<PayrollViewProps>) {
  const { methods } = useDateRangeForm();

  const [exportAnchorEl, setExportAnchorEl] = useState<null | HTMLElement>(null);
  const [currentTab, setCurrentTab] = useState(0);
  const exportOpen = Boolean(exportAnchorEl);

  const company = useSelector((state) => state.app.company);

  const [exportPdfReport] = useExportPdfReportMutation();
  const [exportCsvReport] = useExportCsvReportMutation();

  const currentYear = new Date().getFullYear();
  const ytdStartDate = dateRange?.startDate || new Date(currentYear, 0, 1);
  const ytdEndDate = dateRange?.endDate || new Date();
  const effectiveDateRange = {
    startDate: ytdStartDate,
    endDate: ytdEndDate,
    reportId: dateRange?.reportId || '',
  };

  const currentDocumentId = dateRange?.reportId ? Number(dateRange.reportId) : null;
  const currentCsvDocumentId = dateRange?.csvReportId ? Number(dateRange.csvReportId) : null;
  const reportName = dateRange?.reportName;

  const handleExportClick = (event: React.MouseEvent<HTMLElement>) => {
    setExportAnchorEl(event.currentTarget);
  };

  const handleExportClose = () => {
    setExportAnchorEl(null);
  };

  const handleExportPDF = async () => {
    handleExportClose();

    if (!currentDocumentId || !company?.id) {
      toast.warning('Please generate the report first');
      return;
    }

    try {
      await exportReportPDF(exportPdfReport, Number(company.id), currentDocumentId, reportName);
      toast.success('Report exported successfully!');
    } catch {
      toast.error('Failed to export report. Please try again.');
    }
  };

  const handleExportCSV = async () => {
    handleExportClose();

    if (!currentCsvDocumentId || !company?.id) {
      toast.warning('Please generate the report first');
      return;
    }

    try {
      const blob = await exportCsvReport({
        companyId: Number(company.id),
        documentId: currentCsvDocumentId,
      }).unwrap();

      downloadBlob(blob, `${reportName}.csv`);
      toast.success('CSV report exported successfully!');
    } catch {
      toast.error('Failed to export CSV report. Please try again.');
    }
  };

  return (
    <Form methods={methods}>
      <Stack spacing={4}>
        {/* Header with Date Range and Export */}
        <Stack direction="row" spacing={2} alignItems="center" justifyContent="space-between">
          <Stack direction="row" spacing={2} alignItems="center">
            <Typography variant="h6" sx={{ ml: 2 }}>
              {reportName}
            </Typography>
          </Stack>

          <Stack direction="row" spacing={1}>
            <Button
              variant="contained"
              startIcon={<Iconify icon="solar:download-bold" />}
              endIcon={<Iconify icon="eva:arrow-ios-downward-fill" />}
              onClick={handleExportClick}
            >
              Export
            </Button>
            {onBack && (
              <Button variant="outlined" onClick={onBack}>
                Back
              </Button>
            )}
          </Stack>

          <Menu
            anchorEl={exportAnchorEl}
            open={exportOpen}
            onClose={handleExportClose}
            anchorOrigin={{
              vertical: 'bottom',
              horizontal: 'right',
            }}
            transformOrigin={{
              vertical: 'top',
              horizontal: 'right',
            }}
          >
            <MenuItem onClick={handleExportPDF}>
              <Iconify icon="solar:file-text-bold" sx={{ mr: 1 }} />
              Export as PDF
            </MenuItem>
            <MenuItem onClick={handleExportCSV}>
              <Iconify icon="solar:download-bold" sx={{ mr: 1 }} />
              Export as CSV
            </MenuItem>
          </Menu>
        </Stack>

        {/* Tabbed Report Sections */}
        <Card variant="outlined">
          <Tabs
            value={currentTab}
            onChange={(_, newValue) => setCurrentTab(newValue)}
            sx={{ borderBottom: 1, borderColor: 'divider', px: 3 }}
          >
            <Tab label="Company Summary" />
            <Tab label="Payee Report" />
            <Tab label="Union Report" />
          </Tabs>

          <Box sx={{ p: 0 }}>
            <Box sx={{ display: currentTab === 0 ? 'block' : 'none' }}>
              <CompanySummaryTab dateRange={effectiveDateRange} hideHeader hideNavigation />
            </Box>
            <Box sx={{ display: currentTab === 1 ? 'block' : 'none' }}>
              <PayeeReportsTabEnhanced dateRange={effectiveDateRange} hideHeader hideNavigation />
            </Box>
            <Box sx={{ display: currentTab === 2 ? 'block' : 'none' }}>
              <UnionReportsTab dateRange={effectiveDateRange} hideHeader hideNavigation />
            </Box>
          </Box>
        </Card>
      </Stack>
    </Form>
  );
}
