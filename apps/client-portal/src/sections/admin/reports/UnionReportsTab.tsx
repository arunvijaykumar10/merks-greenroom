import dayjs from 'dayjs';
import { useState } from 'react';
import { varAlpha } from 'minimal-shared/utils';
import { some, slice, filter, values, orderBy } from 'lodash';

import {
  Table,
  Stack,
  Button,
  TableRow,
  TableBody,
  TableCell,
  TableHead,
  Typography,
} from '@mui/material';

import { useSelector } from 'src/redux/store';
import { selectCurrentCompanyId } from 'src/redux/slice/selectors';
import { useGetUnionReportsQuery } from 'src/pages/admin/reports/api';

import { Form } from 'src/components/hook-form';
import { useTable } from 'src/components/table';
import { Scrollbar } from 'src/components/scrollbar';
import { SplashScreen } from 'src/components/loading-screen';

import { useDateRangeForm } from './hooks/useDateRangeForm';
import { SortableTableHeader } from './components/TableHeader';
import { ReportSearchBar } from './components/ReportSearchBar';
import { ReportTableWrapper } from './components/ReportTableWrapper';

// ----------------------------------------------------------------------

interface UnionReportData {
  id: number;
  weekEnding: string;
  checkDate: string;
  unionName: string;
  payrollId: string;
  payeeName: string;
  jobTitle: string;
  unionPaid: number;
}

// ----------------------------------------------------------------------

interface UnionReportsTabProps {
  readonly dateRange: {
    readonly startDate: Date;
    readonly endDate: Date;
    readonly reportId: string;
  };
  readonly onBack?: () => void;
  readonly onDone?: () => void;
  readonly hideHeader?: boolean;
  readonly hideNavigation?: boolean;
}

export default function UnionReportsTab({
  dateRange,
  onBack,
  onDone,
  hideHeader = false,
  hideNavigation = false,
}: Readonly<UnionReportsTabProps>) {
  const { methods } = useDateRangeForm();

  const [searchTerm, setSearchTerm] = useState('');

  const table = useTable({ defaultOrderBy: 'weekEnding', defaultOrder: 'desc' });
  const currentCompanyId = useSelector(selectCurrentCompanyId);

  const effectiveStartDate = dateRange.startDate;
  const effectiveEndDate = dateRange.endDate;

  const { data: unionReportsResponse, isLoading } = useGetUnionReportsQuery(
    {
      companyId: currentCompanyId,
      report_start_date: effectiveStartDate ? dayjs(effectiveStartDate).format('YYYY-MM-DD') : '',
      report_end_date: effectiveEndDate ? dayjs(effectiveEndDate).format('YYYY-MM-DD') : '',
    },
    {
      skip: !currentCompanyId,
    }
  );

  const hasMessage = unionReportsResponse?.message;
  const isProcessingOrPending = ['processing', 'pending'].includes(
    unionReportsResponse?.status || ''
  );
  const transformedData: UnionReportData[] =
    unionReportsResponse?.union_reports?.map((item, index) => ({
      id: item.payroll_id,
      weekEnding: item.week_ending,
      checkDate: item.check_date,
      unionName: item.union_name,
      payrollId: item.payroll_id.toString(),
      payeeName: item.payee_name,
      jobTitle: item.job_title,
      unionPaid: item.union_paid,
    })) || [];

  const filteredData = filter(transformedData, (item) =>
    some(values(item), (value) => value.toString().toLowerCase().includes(searchTerm.toLowerCase()))
  );

  const sortedData = orderBy(filteredData, [table.orderBy], [table.order]);

  const paginatedData = slice(
    sortedData,
    table.page * table.rowsPerPage,
    table.page * table.rowsPerPage + table.rowsPerPage
  );

  if (isLoading) {
    return <SplashScreen />;
  }

  const renderSortableHeader = (key: keyof UnionReportData, label: string) => (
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
          <Stack direction="row" spacing={2} alignItems="center" justifyContent="space-between">
            <ReportSearchBar
              searchTerm={searchTerm}
              onSearchChange={setSearchTerm}
              placeholder="Search union reports..."
              statusText={`${filteredData.length} union reports`}
            />
            {!hideNavigation && (
              <Stack direction="row" spacing={1}>
                {onBack && (
                  <Button variant="outlined" onClick={onBack}>
                    Back
                  </Button>
                )}
                {onDone && (
                  <Button variant="contained" onClick={onDone}>
                    Done
                  </Button>
                )}
              </Stack>
            )}
          </Stack>
        )}

        <ReportTableWrapper
          isLoading={isLoading}
          isEmpty={!!hasMessage || isProcessingOrPending || filteredData.length === 0}
          emptyTitle={unionReportsResponse?.message || 'No union reports found'}
          page={table.page}
          count={filteredData.length}
          rowsPerPage={table.rowsPerPage}
          onPageChange={table.onChangePage}
          onRowsPerPageChange={table.onChangeRowsPerPage}
        >
          <Scrollbar>
            <Table sx={{ minWidth: 600 }}>
              <TableHead>
                <TableRow
                  sx={{
                    bgcolor: (theme) => varAlpha(theme.vars.palette.grey['500Channel'], 0.04),
                  }}
                >
                  <TableCell>{renderSortableHeader('weekEnding', 'Week Ending')}</TableCell>
                  <TableCell>
                    {renderSortableHeader('checkDate', 'Check Date (if paid by check)')}
                  </TableCell>
                  <TableCell>{renderSortableHeader('unionName', 'Unions Paid')}</TableCell>
                  <TableCell>{renderSortableHeader('payrollId', 'Payroll ID')}</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {paginatedData.map((row) => (
                  <TableRow key={row.id} hover>
                    <TableCell>
                      <Typography variant="subtitle2" fontWeight={600}>
                        {row.weekEnding}
                      </Typography>
                    </TableCell>
                    <TableCell>
                      <Typography variant="subtitle2">{row.checkDate || '-'}</Typography>
                    </TableCell>
                    <TableCell>
                      <Typography variant="subtitle2">{row.unionName}</Typography>
                    </TableCell>
                    <TableCell>
                      <Typography variant="subtitle2" color="primary.main" fontWeight={600}>
                        #{row.payrollId}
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
