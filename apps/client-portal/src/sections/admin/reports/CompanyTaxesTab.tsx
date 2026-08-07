import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { varAlpha } from 'minimal-shared/utils';
import { some, slice, filter, values, orderBy } from 'lodash';

import {
  Card,
  Grid,
  Chip,
  Table,
  Stack,
  Button,
  Select,
  TableRow,
  MenuItem,
  TableBody,
  TableCell,
  TableHead,
  TextField,
  Typography,
  InputLabel,
  FormControl,
} from '@mui/material';

import { fDate } from 'src/utils/format-time';

import { Form } from 'src/components/hook-form';
import { useTable } from 'src/components/table';
import { Scrollbar } from 'src/components/scrollbar';

import { SortableTableHeader } from './components/TableHeader';
import { ReportSearchBar } from './components/ReportSearchBar';
import { ReportTableWrapper } from './components/ReportTableWrapper';

// ----------------------------------------------------------------------

interface TaxReport {
  id: number;
  filingDate: string;
  type: string;
  period: string;
  form: string;
  status: string;
}

// Mock data - replace with actual API call
const MOCK_TAX_REPORTS: TaxReport[] = [
  {
    id: 1,
    filingDate: '2024-04-15',
    type: 'Federal',
    period: 'Q1 2024',
    form: '941',
    status: 'Filed',
  },
  {
    id: 2,
    filingDate: '2024-04-30',
    type: 'NY',
    period: 'Q1 2024',
    form: 'NYS-45',
    status: 'Filed',
  },
  {
    id: 3,
    filingDate: '2024-07-15',
    type: 'Federal',
    period: 'Q2 2024',
    form: '941',
    status: 'Filed',
  },
];

interface CompanyTaxesTabProps {
  readonly onBack?: () => void;
}

export default function CompanyTaxesTab({ onBack }: Readonly<CompanyTaxesTabProps>) {
  const methods = useForm();
  const [searchTerm, setSearchTerm] = useState('');
  const [filters, setFilters] = useState({
    yearFrom: '',
    yearTo: '',
    type: '',
    period: '',
  });

  const table = useTable({ defaultOrderBy: 'filingDate', defaultOrder: 'desc' });

  const filteredData = filter(MOCK_TAX_REPORTS, (item) => {
    const matchesSearch = some(values(item), (val) =>
      String(val).toLowerCase().includes(searchTerm.toLowerCase())
    );
    const matchesType = !filters.type || item.type === filters.type;
    const matchesPeriod = !filters.period || item.period.includes(filters.period);

    return matchesSearch && matchesType && matchesPeriod;
  });

  const sortedData = orderBy(filteredData, [table.orderBy], [table.order]);
  const paginatedData = slice(
    sortedData,
    table.page * table.rowsPerPage,
    table.page * table.rowsPerPage + table.rowsPerPage
  );

  const renderSortableHeader = (key: keyof TaxReport, label: string) => (
    <SortableTableHeader
      orderBy={table.orderBy}
      order={table.order}
      onSort={table.onSort}
      columnKey={key as string}
      label={label}
    />
  );

  const getStatusColor = (status: string) => {
    switch (status.toLowerCase()) {
      case 'filed':
        return 'success';
      case 'pending':
        return 'warning';
      case 'overdue':
        return 'error';
      default:
        return 'default';
    }
  };

  return (
    <Form methods={methods}>
      <Stack spacing={3}>
        <Stack direction="row" spacing={2} alignItems="center" justifyContent="space-between">
          <ReportSearchBar
            searchTerm={searchTerm}
            onSearchChange={setSearchTerm}
            placeholder="Search tax reports..."
            statusText={`${filteredData.length} tax reports found`}
          />
          <Stack direction="row" spacing={1}>
            {onBack && (
              <Button variant="outlined" onClick={onBack}>
                Back
              </Button>
            )}
          </Stack>
        </Stack>

        {/* Filters */}
        <Card variant="outlined" sx={{ p: 3 }}>
          <Typography variant="h6" sx={{ mb: 2 }}>
            Filter Tax Reports
          </Typography>
          <Grid container spacing={2}>
            <Grid item xs={12} sm={6} md={3}>
              <TextField
                fullWidth
                size="small"
                label="Year From"
                type="number"
                value={filters.yearFrom}
                onChange={(e) => setFilters((prev) => ({ ...prev, yearFrom: e.target.value }))}
              />
            </Grid>
            <Grid item xs={12} sm={6} md={3}>
              <TextField
                fullWidth
                size="small"
                label="Year To"
                type="number"
                value={filters.yearTo}
                onChange={(e) => setFilters((prev) => ({ ...prev, yearTo: e.target.value }))}
              />
            </Grid>
            <Grid item xs={12} sm={6} md={3}>
              <FormControl fullWidth size="small">
                <InputLabel>Type</InputLabel>
                <Select
                  value={filters.type}
                  label="Type"
                  onChange={(e) => setFilters((prev) => ({ ...prev, type: e.target.value }))}
                >
                  <MenuItem value="">All</MenuItem>
                  <MenuItem value="Federal">Federal</MenuItem>
                  <MenuItem value="NY">New York</MenuItem>
                  <MenuItem value="NJ">New Jersey</MenuItem>
                  <MenuItem value="CT">Connecticut</MenuItem>
                  <MenuItem value="PA">Pennsylvania</MenuItem>
                </Select>
              </FormControl>
            </Grid>
            <Grid item xs={12} sm={6} md={3}>
              <FormControl fullWidth size="small">
                <InputLabel>Period</InputLabel>
                <Select
                  value={filters.period}
                  label="Period"
                  onChange={(e) => setFilters((prev) => ({ ...prev, period: e.target.value }))}
                >
                  <MenuItem value="">All</MenuItem>
                  <MenuItem value="Quarterly">Quarterly</MenuItem>
                  <MenuItem value="Yearly">Yearly</MenuItem>
                </Select>
              </FormControl>
            </Grid>
          </Grid>
          <Stack direction="row" spacing={1} sx={{ mt: 2 }}>
            <Button
              size="small"
              onClick={() => setFilters({ yearFrom: '', yearTo: '', type: '', period: '' })}
            >
              Clear All
            </Button>
          </Stack>
        </Card>

        <ReportTableWrapper
          isEmpty={filteredData.length === 0}
          emptyTitle="No tax reports found"
          emptyDescription="No tax reports match your current filters."
          page={table.page}
          count={filteredData.length}
          rowsPerPage={table.rowsPerPage}
          onPageChange={table.onChangePage}
          onRowsPerPageChange={table.onChangeRowsPerPage}
        >
          <Scrollbar>
            <Table sx={{ minWidth: 800 }}>
              <TableHead>
                <TableRow
                  sx={{
                    bgcolor: (theme) => varAlpha(theme.vars.palette.grey['500Channel'], 0.04),
                  }}
                >
                  <TableCell>{renderSortableHeader('filingDate', 'Filing Date')}</TableCell>
                  <TableCell>{renderSortableHeader('type', 'Type')}</TableCell>
                  <TableCell>{renderSortableHeader('period', 'Period')}</TableCell>
                  <TableCell>{renderSortableHeader('form', 'Form')}</TableCell>
                  <TableCell>{renderSortableHeader('status', 'Status')}</TableCell>
                  <TableCell align="center">Actions</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {paginatedData.map((row) => (
                  <TableRow
                    key={row.id}
                    hover
                    sx={{ cursor: 'pointer' }}
                    onClick={() => {
                      // Navigate to tax form details
                      console.log('Navigate to tax form:', row.id);
                    }}
                  >
                    <TableCell>
                      <Typography variant="body2">{fDate(row.filingDate)}</Typography>
                    </TableCell>
                    <TableCell>
                      <Typography variant="body2">{row.type}</Typography>
                    </TableCell>
                    <TableCell>
                      <Typography variant="body2">{row.period}</Typography>
                    </TableCell>
                    <TableCell>
                      <Typography variant="subtitle2" fontWeight={600}>
                        {row.form}
                      </Typography>
                    </TableCell>
                    <TableCell>
                      <Chip label={row.status} color={getStatusColor(row.status)} size="small" />
                    </TableCell>
                    <TableCell align="center">
                      <Typography
                        variant="body2"
                        color="primary"
                        sx={{ '&:hover': { textDecoration: 'underline' } }}
                      >
                        View Form
                      </Typography>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </Scrollbar>
        </ReportTableWrapper>
      </Stack>
    </Form>
  );
}
