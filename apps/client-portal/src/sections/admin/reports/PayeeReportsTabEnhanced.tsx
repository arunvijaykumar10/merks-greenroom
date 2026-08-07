import type { PayeeLineItem } from 'src/pages/admin/reports/types';

import { map } from 'lodash';
import { useState } from 'react';
import { varAlpha } from 'minimal-shared/utils';

import {
  Card,
  Chip,
  Grid2,
  Stack,
  Table,
  Button,
  Select,
  MenuItem,
  TableRow,
  Collapse,
  TableBody,
  TableCell,
  TableHead,
  Typography,
  InputLabel,
  FormControl,
} from '@mui/material';

import { fCurrency } from 'src/utils/format-number';

import { Form } from 'src/components/hook-form';
import { useTable } from 'src/components/table';
import { Iconify } from 'src/components/iconify';
import { Scrollbar } from 'src/components/scrollbar';

import { getPayeeTypeColor } from './utils/payeeHelpers';
import { useDateRangeForm } from './hooks/useDateRangeForm';
import { SortableTableHeader } from './components/TableHeader';
import { ReportSearchBar } from './components/ReportSearchBar';
import { PayeeDetailsDialog } from './components/PayeeDetailsDialog';
import { ReportTableWrapper } from './components/ReportTableWrapper';
import { usePayeeDetails, usePayeeReportData } from './hooks/usePayeeReportData';

// ----------------------------------------------------------------------

interface PayeeReportsTabProps {
  readonly dateRange: {
    readonly startDate: Date;
    readonly endDate: Date;
    readonly reportId: string;
  };
  readonly onNext?: () => void;
  readonly onBack?: () => void;
  readonly hideHeader?: boolean;
  readonly hideNavigation?: boolean;
}

export default function PayeeReportsTabEnhanced({
  dateRange,
  onNext,
  onBack,
  hideHeader = false,
  hideNavigation = false,
}: Readonly<PayeeReportsTabProps>) {
  const { methods } = useDateRangeForm();

  const [searchTerm, setSearchTerm] = useState('');
  const [selectedPayee, setSelectedPayee] = useState<PayeeLineItem | null>(null);
  const [filters, setFilters] = useState({
    state: '',
    gender: '',
    ageGroup: '',
    unemployment: '',
    payeeType: '',
  });
  const [filtersOpen, setFiltersOpen] = useState(false);

  const effectiveStartDate = dateRange.startDate;
  const effectiveEndDate = dateRange.endDate;

  const table = useTable({ defaultOrderBy: 'full_name' });

  const {
    reportData,
    isFetching,
    hasMessage,
    isProcessingOrPending,
    filteredData,
    paginatedData,
    statusText,
  } = usePayeeReportData(effectiveStartDate, effectiveEndDate, searchTerm, table);

  const payeeDetails = usePayeeDetails(selectedPayee);

  const renderSortableHeader = (key: keyof PayeeLineItem, label: string) => (
    <SortableTableHeader
      orderBy={table.orderBy}
      order={table.order}
      onSort={table.onSort}
      columnKey={key as string}
      label={label}
    />
  );

  return (
    <Form methods={methods}>
      <Stack spacing={3}>
        {!hideHeader && (
          <Stack spacing={2}>
            <Stack direction="row" spacing={2} alignItems="center" justifyContent="space-between">
              <ReportSearchBar
                searchTerm={searchTerm}
                onSearchChange={setSearchTerm}
                placeholder="Search payee reports..."
                statusText={statusText}
              >
                <Button
                  variant="outlined"
                  startIcon={<Iconify icon="ic:round-filter-list" />}
                  onClick={() => setFiltersOpen(!filtersOpen)}
                  color={Object.values(filters).some(Boolean) ? 'primary' : 'inherit'}
                >
                  Filters
                  {Object.values(filters).some(Boolean) && (
                    <Chip
                      size="small"
                      label={Object.values(filters).filter(Boolean).length}
                      sx={{ ml: 1, minWidth: 20, height: 20 }}
                    />
                  )}
                </Button>
              </ReportSearchBar>
              {!hideNavigation && (
                <Stack direction="row" spacing={1}>
                  {onBack && (
                    <Button variant="outlined" onClick={onBack}>
                      Back
                    </Button>
                  )}
                  {onNext && (
                    <Button variant="contained" onClick={onNext}>
                      Next
                    </Button>
                  )}
                </Stack>
              )}
            </Stack>
          </Stack>
        )}

        <Collapse in={filtersOpen && !hideHeader}>
          <Card variant="outlined" sx={{ p: 3 }}>
            <Typography variant="h6" sx={{ mb: 2 }}>
              Filter Payees by Demographics
            </Typography>
            <Grid2 container spacing={2}>
              <Grid2 size={{ xs: 12, sm: 6, md: 2.4 }}>
                <FormControl fullWidth size="small">
                  <InputLabel>State of Residence</InputLabel>
                  <Select
                    value={filters.state}
                    label="State of Residence"
                    onChange={(e) => setFilters((prev) => ({ ...prev, state: e.target.value }))}
                  >
                    <MenuItem value="">All States</MenuItem>
                    <MenuItem value="NY">New York</MenuItem>
                    <MenuItem value="CA">California</MenuItem>
                    <MenuItem value="FL">Florida</MenuItem>
                    <MenuItem value="TX">Texas</MenuItem>
                    <MenuItem value="IL">Illinois</MenuItem>
                  </Select>
                </FormControl>
              </Grid2>
              <Grid2 size={{ xs: 12, sm: 6, md: 2.4 }}>
                <FormControl fullWidth size="small">
                  <InputLabel>Payee Type</InputLabel>
                  <Select
                    value={filters.payeeType}
                    label="Payee Type"
                    onChange={(e) => setFilters((prev) => ({ ...prev, payeeType: e.target.value }))}
                  >
                    <MenuItem value="">All Types</MenuItem>
                    <MenuItem value="employee">Employee</MenuItem>
                    <MenuItem value="contractor">Contractor</MenuItem>
                    <MenuItem value="loanout">Loan-out</MenuItem>
                    <MenuItem value="vendor">Vendor</MenuItem>
                  </Select>
                </FormControl>
              </Grid2>
              <Grid2 size={{ xs: 12, sm: 6, md: 2.4 }}>
                <FormControl fullWidth size="small">
                  <InputLabel>Gender</InputLabel>
                  <Select
                    value={filters.gender}
                    label="Gender"
                    onChange={(e) => setFilters((prev) => ({ ...prev, gender: e.target.value }))}
                  >
                    <MenuItem value="">All Genders</MenuItem>
                    <MenuItem value="male">Male</MenuItem>
                    <MenuItem value="female">Female</MenuItem>
                    <MenuItem value="other">Other</MenuItem>
                  </Select>
                </FormControl>
              </Grid2>
              <Grid2 size={{ xs: 12, sm: 6, md: 2.4 }}>
                <FormControl fullWidth size="small">
                  <InputLabel>Age Group</InputLabel>
                  <Select
                    value={filters.ageGroup}
                    label="Age Group"
                    onChange={(e) => setFilters((prev) => ({ ...prev, ageGroup: e.target.value }))}
                  >
                    <MenuItem value="">All Ages</MenuItem>
                    <MenuItem value="18-25">18-25</MenuItem>
                    <MenuItem value="26-35">26-35</MenuItem>
                    <MenuItem value="36-45">36-45</MenuItem>
                    <MenuItem value="46-55">46-55</MenuItem>
                    <MenuItem value="56+">56+</MenuItem>
                  </Select>
                </FormControl>
              </Grid2>
              <Grid2 size={{ xs: 12, sm: 6, md: 2.4 }}>
                <FormControl fullWidth size="small">
                  <InputLabel>Unemployment</InputLabel>
                  <Select
                    value={filters.unemployment}
                    label="Unemployment"
                    onChange={(e) =>
                      setFilters((prev) => ({ ...prev, unemployment: e.target.value }))
                    }
                  >
                    <MenuItem value="">All</MenuItem>
                    <MenuItem value="eligible">Eligible</MenuItem>
                    <MenuItem value="not-eligible">Not Eligible</MenuItem>
                  </Select>
                </FormControl>
              </Grid2>
            </Grid2>
            <Stack direction="row" spacing={1} sx={{ mt: 2 }}>
              <Button
                size="small"
                onClick={() =>
                  setFilters({
                    state: '',
                    gender: '',
                    ageGroup: '',
                    unemployment: '',
                    payeeType: '',
                  })
                }
              >
                Clear All
              </Button>
            </Stack>
          </Card>
        </Collapse>
        <ReportTableWrapper
          isLoading={isFetching}
          isEmpty={!!hasMessage || isProcessingOrPending || filteredData.length === 0}
          emptyTitle={reportData?.message || 'No payee reports found'}
          page={table.page}
          count={filteredData.length}
          rowsPerPage={table.rowsPerPage}
          onPageChange={table.onChangePage}
          onRowsPerPageChange={table.onChangeRowsPerPage}
        >
          <Scrollbar>
            <Table sx={{ minWidth: 1600 }}>
              <TableHead>
                <TableRow
                  sx={{
                    bgcolor: (theme) => varAlpha(theme.vars.palette.grey['500Channel'], 0.04),
                  }}
                >
                  <TableCell>{renderSortableHeader('full_name', 'Payee Name')}</TableCell>
                  <TableCell>{renderSortableHeader('ssn', 'SSN')}</TableCell>
                  <TableCell>Work Dates</TableCell>
                  <TableCell>{renderSortableHeader('payee_type', 'Type')}</TableCell>
                  <TableCell>Union</TableCell>
                  <TableCell>{renderSortableHeader('job_title', 'Job Title')}</TableCell>
                  <TableCell>{renderSortableHeader('department', 'Department')}</TableCell>
                  <TableCell>{renderSortableHeader('work_state', 'Work State')}</TableCell>
                  <TableCell>{renderSortableHeader('residential_state', 'Res. State')}</TableCell>
                  <TableCell align="right">{renderSortableHeader('wages', 'Wages')}</TableCell>
                  <TableCell align="right">Reimbursements</TableCell>
                  <TableCell align="right">Allowances</TableCell>
                  <TableCell align="right">Greenroom Fee</TableCell>
                  <TableCell align="right">Federal Tax</TableCell>
                  <TableCell align="right">FICA</TableCell>
                  <TableCell align="right">Medicare</TableCell>
                  <TableCell align="right">Net Pay</TableCell>
                  <TableCell align="center">Actions</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {map(paginatedData, (row: PayeeLineItem) => {
                  const { raw } = row;
                  const reimbursements = raw.reimbursements?.total || 0;
                  const allowances = raw.additions?.total || 0;
                  const greenroomFee =
                    raw.employer_fringe?.breakdowns?.find((b) =>
                      b.category.toLowerCase().includes('greenroom')
                    )?.amount || 0;
                  const federalTax =
                    raw.taxes?.breakdowns?.find((b) => b.category.toLowerCase().includes('federal'))
                      ?.amount || 0;
                  const fica =
                    raw.taxes?.breakdowns?.find((b) => b.category.toLowerCase().includes('fica'))
                      ?.amount || 0;
                  const medicare =
                    raw.taxes?.breakdowns?.find((b) =>
                      b.category.toLowerCase().includes('medicare')
                    )?.amount || 0;

                  return (
                    <TableRow
                      key={row.id}
                      hover
                      onClick={() => setSelectedPayee(row)}
                      sx={{ cursor: 'pointer' }}
                    >
                      <TableCell>
                        <Typography variant="subtitle2" fontWeight={600}>
                          {row.full_name}
                        </Typography>
                      </TableCell>
                      <TableCell>{row.ssn || '-'}</TableCell>
                      <TableCell>-</TableCell>
                      <TableCell>
                        <Chip
                          label={row.payee_type}
                          color={getPayeeTypeColor(row.payee_type)}
                          size="small"
                        />
                      </TableCell>
                      <TableCell>-</TableCell>
                      <TableCell>{row.job_title || '-'}</TableCell>
                      <TableCell>{row.department || '-'}</TableCell>
                      <TableCell>{row.work_state || '-'}</TableCell>
                      <TableCell>{row.residential_state || '-'}</TableCell>
                      <TableCell align="right">
                        <Typography variant="subtitle2" color="primary.main">
                          {fCurrency(row.wages)}
                        </Typography>
                      </TableCell>
                      <TableCell align="right">
                        <Typography variant="body2">{fCurrency(reimbursements)}</Typography>
                      </TableCell>
                      <TableCell align="right">
                        <Typography variant="body2" color="success.main">
                          {fCurrency(allowances)}
                        </Typography>
                      </TableCell>
                      <TableCell align="right">
                        <Typography variant="body2">{fCurrency(greenroomFee)}</Typography>
                      </TableCell>
                      <TableCell align="right">
                        <Typography variant="body2" color="error.main">
                          {fCurrency(federalTax)}
                        </Typography>
                      </TableCell>
                      <TableCell align="right">
                        <Typography variant="body2" color="error.main">
                          {fCurrency(fica)}
                        </Typography>
                      </TableCell>
                      <TableCell align="right">
                        <Typography variant="body2" color="error.main">
                          {fCurrency(medicare)}
                        </Typography>
                      </TableCell>
                      <TableCell align="right">
                        <Typography variant="subtitle2" color="primary.main" fontWeight={600}>
                          {fCurrency(raw.net_pay || 0)}
                        </Typography>
                      </TableCell>
                      <TableCell align="center">
                        <Typography
                          variant="body2"
                          color="primary"
                          sx={{ '&:hover': { textDecoration: 'underline' } }}
                        >
                          View Details
                        </Typography>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </Scrollbar>
        </ReportTableWrapper>

        <PayeeDetailsDialog
          payee={selectedPayee}
          payeeDetails={payeeDetails}
          onClose={() => setSelectedPayee(null)}
          getPayeeTypeColorFn={getPayeeTypeColor}
          variant="enhanced"
        />
      </Stack>
    </Form>
  );
}
