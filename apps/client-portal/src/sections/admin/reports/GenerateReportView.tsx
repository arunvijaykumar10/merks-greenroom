import dayjs from 'dayjs';
import { useMemo, useState, useCallback } from 'react';

import { DatePicker } from '@mui/x-date-pickers/DatePicker';
import {
  Box,
  Card,
  Stack,
  Table,
  alpha,
  Alert,
  Button,
  Select,
  TableRow,
  MenuItem,
  TableBody,
  TableCell,
  TableHead,
  Typography,
  InputLabel,
  FormControl,
} from '@mui/material';

import { fDate } from 'src/utils/format-time';

import { useSelector } from 'src/redux/store';
import {
  useGetPayrollRunsQuery,
  useGetReportHistoryQuery,
  useGenerateReportMutation,
  useExportPdfReportMutation,
  useExportCsvReportMutation,
} from 'src/pages/admin/reports/api';

import { Form } from 'src/components/hook-form';
import { Iconify } from 'src/components/iconify';
import { Scrollbar } from 'src/components/scrollbar';
import { EmptyContent } from 'src/components/empty-content';
import { TablePaginationCustom } from 'src/components/table';

import { exportReportPDF } from './utils/PDFExport';
import { useDateRangeForm } from './hooks/useDateRangeForm';
import {
  getCompletedYears,
  getCompletedMonths,
  calculateDateRange,
  hasAvailablePeriods,
  getCompletedQuarters,
  getSelectedPeriodLabel,
  getUniqueYearsFromMonths,
  isGenerateButtonDisabled,
  getUniqueYearsFromQuarters,
} from './utils/dateUtils';

// ----------------------------------------------------------------------

interface GenerateReportViewProps {
  readonly reportType?: string;
  readonly onGenerateReports: (
    startDate: Date,
    endDate: Date,
    reportId: string,
    csvReportId: string,
    reportName?: string
  ) => void;
}

export default function GenerateReportView({
  reportType = 'payroll-register',
  onGenerateReports,
}: Readonly<GenerateReportViewProps>) {
  const { methods, startDate, endDate, handleApplyDateRange } = useDateRangeForm();

  const [isGenerating, setIsGenerating] = useState(false);
  const [period, setPeriod] = useState<string>('');
  const [monthlyPeriod, setMonthlyPeriod] = useState<string>('');
  const [monthlyYear, setMonthlyYear] = useState<string>('');
  const [quarterlyPeriod, setQuarterlyPeriod] = useState<string>('');
  const [quarterlyYear, setQuarterlyYear] = useState<string>('');
  const [yearlyPeriod, setYearlyPeriod] = useState<string>('');
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(5);

  const company = useSelector((state) => state.app.company);
  const companyId = company?.id;

  const currentYear = new Date().getFullYear();
  const currentMonth = new Date().getMonth();
  const companyCreatedAt = company?.created_at ? new Date(company.created_at) : new Date();
  const companyCreatedYear = companyCreatedAt.getFullYear();
  const companyCreatedMonth = companyCreatedAt.getMonth();

  const completedMonths = getCompletedMonths(
    currentYear,
    currentMonth,
    companyCreatedYear,
    companyCreatedMonth
  );
  const completedYears = getCompletedYears(currentYear, companyCreatedYear);
  const completedQuarters = getCompletedQuarters(
    currentYear,
    currentMonth,
    companyCreatedYear,
    companyCreatedMonth
  );

  const { hasCompletedMonths, hasCompletedQuarters, hasCompletedYears } = hasAvailablePeriods(
    completedMonths,
    completedQuarters,
    completedYears
  );

  const resetPeriodStates = (selectedPeriod: string) => {
    const resetActions = {
      monthly: () => {
        setMonthlyPeriod('');
        setMonthlyYear('');
      },
      quarterly: () => {
        setQuarterlyPeriod('');
        setQuarterlyYear('');
      },
      yearly: () => setYearlyPeriod(''),
    };

    const action = resetActions[selectedPeriod as keyof typeof resetActions];
    if (action) {
      action();
    } else {
      calculateDateRange(selectedPeriod, currentYear, methods);
    }
  };

  const handlePeriodChange = (selectedPeriod: string) => {
    setPeriod(selectedPeriod);
    resetPeriodStates(selectedPeriod);
  };

  const handleMonthlyChange = (selectedMonth: string) => {
    setMonthlyPeriod(selectedMonth);
    if (selectedMonth && monthlyYear) {
      calculateDateRange(`month-${monthlyYear}-${selectedMonth}`, currentYear, methods);
    }
  };

  const handleMonthlyYearChange = (selectedYear: string) => {
    setMonthlyYear(selectedYear);
    if (monthlyPeriod && selectedYear) {
      calculateDateRange(`month-${selectedYear}-${monthlyPeriod}`, currentYear, methods);
    }
  };

  const handleQuarterlyChange = (selectedQuarter: string) => {
    setQuarterlyPeriod(selectedQuarter);
    if (selectedQuarter && quarterlyYear) {
      calculateDateRange(`quarter-${quarterlyYear}-${selectedQuarter}`, currentYear, methods);
    }
  };

  const handleQuarterlyYearChange = (selectedYear: string) => {
    setQuarterlyYear(selectedYear);
    if (quarterlyPeriod && selectedYear) {
      calculateDateRange(`quarter-${selectedYear}-${quarterlyPeriod}`, currentYear, methods);
    }
  };

  const handleYearlyChange = (selectedYear: string) => {
    setYearlyPeriod(selectedYear);
    calculateDateRange(selectedYear, currentYear, methods);
  };

  const { data: payrollRunsData, isLoading } = useGetPayrollRunsQuery(
    {
      companyId: Number(companyId),
      report_start_date: dayjs(startDate).format('YYYY-MM-DD'),
      report_end_date: dayjs(endDate).format('YYYY-MM-DD'),
    },
    {
      skip: !companyId || !startDate || !endDate,
    }
  );

  const { data: reportHistoryData, refetch: refetchReportHistory } = useGetReportHistoryQuery(
    { companyId: Number(companyId) },
    { skip: !companyId }
  );
  const [generateReport] = useGenerateReportMutation();
  const [exportPdfReport] = useExportPdfReportMutation();
  const [exportCsvReport] = useExportCsvReportMutation();
  const payrollRuns = useMemo(() => payrollRunsData?.payroll_runs || [], [payrollRunsData]);

  const paginatedReports = useMemo(() => {
    const reports = reportHistoryData?.reports || [];
    return reports.slice(page * rowsPerPage, page * rowsPerPage + rowsPerPage);
  }, [reportHistoryData?.reports, page, rowsPerPage]);

  const handlePageChange = useCallback((event: unknown, newPage: number) => {
    setPage(newPage);
  }, []);

  const handleRowsPerPageChange = useCallback((event: React.ChangeEvent<HTMLInputElement>) => {
    setRowsPerPage(Number.parseInt(event.target.value, 10));
    setPage(0);
  }, []);
  const handleGenerateReport = async () => {
    const reportStartDate = startDate;
    const reportEndDate = endDate;

    if (reportStartDate && reportEndDate && companyId) {
      setIsGenerating(true);
      try {
        const result = await generateReport({
          companyId: Number(companyId),
          report_type: reportType,
          start_date: dayjs(reportStartDate).format('YYYY-MM-DD'),
          end_date: dayjs(reportEndDate).format('YYYY-MM-DD'),
          selected_period: getSelectedPeriodLabel(
            period,
            currentYear,
            monthlyPeriod && monthlyYear ? `month-${monthlyYear}-${monthlyPeriod}` : '',
            quarterlyPeriod && quarterlyYear ? `quarter-${quarterlyYear}-${quarterlyPeriod}` : '',
            yearlyPeriod
          ),
        }).unwrap();

        const updatedReports = await refetchReportHistory();
        handleApplyDateRange();
        const latestReport = updatedReports.data?.reports?.[0];

        onGenerateReports(
          reportStartDate,
          reportEndDate,
          result.pdf_document.id.toString(),
          result.csv_document.id.toString(),
          latestReport?.report_name
        );
      } catch (error) {
        console.error('Failed to generate report:', error);
      } finally {
        setIsGenerating(false);
      }
    }
  };

  const renderEmptyState = (title: string, description: string) => (
    <TableRow>
      <TableCell colSpan={7} sx={{ p: 0, border: 'none' }}>
        <EmptyContent filled title={title} description={description} sx={{ py: 10 }} />
      </TableCell>
    </TableRow>
  );

  const renderReportRow = (report: any) => {
    const statusColor = report.status === 'completed' ? 'success' : 'error';
    const statusText = report.status === 'completed' ? 'Completed' : 'Failed';
    const exportPDF = () => handleExportReport(report.pdf_document_id, report.report_name);
    const exportCSV = () => handleCsvExport(report.csv_document_id, report.report_name);

    return (
      <TableRow
        key={report.id}
        sx={{ '&:hover': { bgcolor: (theme) => alpha(theme.palette.primary.main, 0.04) } }}
      >
        <TableCell padding="normal">
          <Typography variant="subtitle2" fontWeight={600}>
            {report.id}
          </Typography>
        </TableCell>
        <TableCell>
          <Typography variant="body2">{report.report_name}</Typography>
        </TableCell>
        <TableCell>
          <Typography variant="body2">
            {report.start_date ? fDate(report.start_date) : '-'}
          </Typography>
        </TableCell>
        <TableCell>
          <Typography variant="body2">{report.end_date ? fDate(report.end_date) : '-'}</Typography>
        </TableCell>
        <TableCell>
          <Typography variant="body2">
            {report.created_at ? fDate(report.created_at) : '-'}
          </Typography>
        </TableCell>
        <TableCell>
          <Box
            sx={{
              px: 1,
              py: 0.5,
              borderRadius: 1,
              display: 'inline-flex',
              alignItems: 'center',
              bgcolor: (theme) => alpha(theme.palette[statusColor].main, 0.16),
              color: (theme) => theme.palette[statusColor].main,
            }}
          >
            <Typography variant="caption" fontWeight={600}>
              {statusText}
            </Typography>
          </Box>
        </TableCell>
        <TableCell>
          <div style={{ display: 'flex', justifyContent: 'space-around' }}>
            <Button
              size="small"
              variant="outlined"
              disabled={!report.pdf_file_url}
              onClick={exportPDF}
            >
              <Iconify icon="solar:file-text-bold" />
            </Button>
            <Button
              size="small"
              variant="outlined"
              disabled={!report.csv_file_url}
              onClick={exportCSV}
            >
              <Iconify icon="solar:download-bold" />
            </Button>
          </div>
        </TableCell>
      </TableRow>
    );
  };

  const renderTableBody = () => {
    if (isLoading) return renderEmptyState('Loading...', '');

    if (!reportHistoryData?.reports?.length) {
      const hasPayrollRuns = payrollRuns.length > 0;
      const title = hasPayrollRuns ? 'No reports generated' : 'No payroll runs available';
      const description = hasPayrollRuns
        ? 'Select a date range and click Generate Report to create reports.'
        : 'Unable to generate reports. Please run payroll first to create reports.';
      return renderEmptyState(title, description);
    }

    return paginatedReports.map(renderReportRow);
  };

  const handleCsvExport = async (documentId: number, reportName: string) => {
    try {
      const blob = await exportCsvReport({
        companyId: Number(companyId),
        documentId,
      }).unwrap();

      const url = globalThis.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${reportName}.csv`;
      document.body.appendChild(a);
      a.click();
      globalThis.URL.revokeObjectURL(url);
      a.remove();
    } catch (error) {
      console.error('Failed to export CSV:', error);
    }
  };

  const handleExportReport = async (documentId: number, reportName?: string) => {
    try {
      await exportReportPDF(exportPdfReport, Number(companyId), documentId, reportName);
    } catch (error) {
      console.error('Failed to export PDF:', error);
    }
  };

  return (
    <Form methods={methods}>
      <Stack spacing={3}>
        {/* Generate Reports Section */}
        <Card variant="outlined" sx={{ p: 3 }}>
          <Typography variant="h6" sx={{ mb: 3 }}>
            Generate Report
          </Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
            Select a date range to generate comprehensive payroll reports including company summary,
            payee details, and union reports.
          </Typography>

          {period && startDate && endDate && !payrollRuns.length && (
            <Alert severity="warning" sx={{ mb: 3, bgcolor: '#e8f5e8' }}>
              No payroll runs available for selected period. Please select a different date range.
            </Alert>
          )}

          <Stack spacing={2}>
            <Stack
              direction="row"
              spacing={2}
              alignItems="flex-start"
              justifyContent="space-between"
            >
              <Stack direction="row" spacing={2} alignItems="flex-start" flex={1}>
                <FormControl size="small" sx={{ minWidth: 200 }}>
                  <InputLabel>Select a Period</InputLabel>
                  <Select
                    value={period}
                    label="Select a Period"
                    onChange={(e) => handlePeriodChange(e.target.value)}
                  >
                    <MenuItem value="last7days">Last 7 Days</MenuItem>
                    {hasCompletedMonths && <MenuItem value="monthly">Monthly</MenuItem>}
                    {hasCompletedQuarters && <MenuItem value="quarterly">Quarterly</MenuItem>}
                    {hasCompletedYears && <MenuItem value="yearly">Yearly</MenuItem>}
                    <MenuItem value="ytd">Year to Date</MenuItem>
                    <MenuItem value="custom">Custom</MenuItem>
                  </Select>
                </FormControl>
                {period === 'monthly' && (
                  <>
                    <FormControl size="small" sx={{ minWidth: 150 }}>
                      <InputLabel>Month</InputLabel>
                      <Select
                        value={monthlyPeriod}
                        label="Month"
                        onChange={(e) => handleMonthlyChange(e.target.value)}
                      >
                        {completedMonths.map((month) => (
                          <MenuItem key={month.value} value={month.month.toString()}>
                            {dayjs().month(month.month).format('MMMM')}
                          </MenuItem>
                        ))}
                      </Select>
                    </FormControl>
                    <FormControl size="small" sx={{ minWidth: 120 }}>
                      <InputLabel>Year</InputLabel>
                      <Select
                        value={monthlyYear}
                        label="Year"
                        onChange={(e) => handleMonthlyYearChange(e.target.value)}
                      >
                        {getUniqueYearsFromMonths(completedMonths).map((year) => (
                          <MenuItem key={year} value={year.toString()}>
                            {year}
                          </MenuItem>
                        ))}
                      </Select>
                    </FormControl>
                  </>
                )}
                {period === 'quarterly' && (
                  <>
                    <FormControl size="small" sx={{ minWidth: 150 }}>
                      <InputLabel>Quarter</InputLabel>
                      <Select
                        value={quarterlyPeriod}
                        label="Quarter"
                        onChange={(e) => handleQuarterlyChange(e.target.value)}
                      >
                        {completedQuarters.map((quarter) => (
                          <MenuItem key={quarter.value} value={quarter.quarter.toString()}>
                            Q{quarter.quarter}
                          </MenuItem>
                        ))}
                      </Select>
                    </FormControl>
                    <FormControl size="small" sx={{ minWidth: 120 }}>
                      <InputLabel>Year</InputLabel>
                      <Select
                        value={quarterlyYear}
                        label="Year"
                        onChange={(e) => handleQuarterlyYearChange(e.target.value)}
                      >
                        {getUniqueYearsFromQuarters(completedQuarters).map((year) => (
                          <MenuItem key={year} value={year.toString()}>
                            {year}
                          </MenuItem>
                        ))}
                      </Select>
                    </FormControl>
                  </>
                )}
                {period === 'yearly' && (
                  <FormControl size="small" sx={{ minWidth: 200 }}>
                    <InputLabel>Select Year</InputLabel>
                    <Select
                      value={yearlyPeriod}
                      label="Select Year"
                      onChange={(e) => handleYearlyChange(e.target.value)}
                    >
                      {completedYears.map((year) => (
                        <MenuItem key={year.value} value={`year-${year.value}`}>
                          {year.label}
                        </MenuItem>
                      ))}
                    </Select>
                  </FormControl>
                )}
                <>
                  {period === 'custom' && (
                    <>
                      <DatePicker
                        label="Start Date"
                        value={startDate ? dayjs(startDate) : null}
                        onChange={(newValue) =>
                          methods.setValue('startDate', newValue?.toDate() as Date)
                        }
                        slotProps={{ textField: { size: 'small' } }}
                      />
                      <DatePicker
                        label="End Date"
                        value={endDate ? dayjs(endDate) : null}
                        onChange={(newValue) =>
                          methods.setValue('endDate', newValue?.toDate() as Date)
                        }
                        minDate={startDate ? dayjs(startDate) : undefined}
                        slotProps={{ textField: { size: 'small' } }}
                      />
                    </>
                  )}

                  {(() => {
                    const showSimplePeriod =
                      period && !['custom', 'monthly', 'quarterly', 'yearly'].includes(period);
                    const showComplexPeriod =
                      (period === 'monthly' && monthlyPeriod && monthlyYear) ||
                      (period === 'quarterly' && quarterlyPeriod && quarterlyYear) ||
                      (period === 'yearly' && yearlyPeriod);

                    return showSimplePeriod || showComplexPeriod ? (
                      <Stack direction="row" spacing={2} alignItems="center">
                        <Typography variant="body2" color="text.secondary">
                          Start Date: <strong>{startDate ? fDate(startDate) : '-'}</strong>
                        </Typography>
                        <Typography variant="body2" color="text.secondary">
                          End Date: <strong>{endDate ? fDate(endDate) : '-'}</strong>
                        </Typography>
                      </Stack>
                    ) : null;
                  })()}
                </>
              </Stack>

              <Stack direction="column" spacing={1} alignItems="flex-end">
                <Button
                  variant="contained"
                  startIcon={
                    <Iconify icon={isGenerating ? 'solar:restart-bold' : 'solar:add-circle-bold'} />
                  }
                  onClick={handleGenerateReport}
                  disabled={isGenerateButtonDisabled({
                    period,
                    monthlyPeriod,
                    monthlyYear,
                    quarterlyPeriod,
                    quarterlyYear,
                    yearlyPeriod,
                    startDate,
                    endDate,
                    payrollRunsLength: payrollRuns.length,
                    isGenerating,
                  })}
                >
                  {isGenerating ? 'Generating...' : 'Generate Report'}
                </Button>
              </Stack>
            </Stack>
          </Stack>
        </Card>

        {/* Report Table */}
        <Card variant="outlined">
          <Box sx={{ p: 3, borderBottom: 1, borderColor: 'divider' }}>
            <Typography variant="h6">Report History</Typography>
          </Box>

          <Box sx={{ position: 'relative' }}>
            <Scrollbar>
              <Table sx={{ minWidth: 960 }}>
                <TableHead>
                  <TableRow sx={{ bgcolor: (theme) => alpha(theme.palette.grey[500], 0.04) }}>
                    <TableCell sx={{ width: 120 }}>ID</TableCell>
                    <TableCell sx={{ width: 200 }}>Report Name</TableCell>
                    <TableCell sx={{ width: 120 }}>Start Date</TableCell>
                    <TableCell sx={{ width: 120 }}>End Date</TableCell>
                    <TableCell sx={{ width: 140 }}>Generated At</TableCell>
                    <TableCell sx={{ width: 120 }}>Status</TableCell>
                    <TableCell sx={{ width: 120 }}>
                      <div style={{ textAlign: 'center' }}>Downloads</div>
                      <div
                        style={{
                          display: 'flex',
                          justifyContent: 'space-around',
                          fontSize: '15px',
                          color: '#666',
                        }}
                      >
                        <span>PDF</span>
                        <span>CSV</span>
                      </div>
                    </TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>{renderTableBody()}</TableBody>
              </Table>
            </Scrollbar>
          </Box>
          <TablePaginationCustom
            page={page}
            count={reportHistoryData?.reports?.length || 0}
            rowsPerPage={rowsPerPage}
            onPageChange={handlePageChange}
            onRowsPerPageChange={handleRowsPerPageChange}
            rowsPerPageOptions={[5, 10, 25]}
          />
        </Card>
      </Stack>
    </Form>
  );
}
