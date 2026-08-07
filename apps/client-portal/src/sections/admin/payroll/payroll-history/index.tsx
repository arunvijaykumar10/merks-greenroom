import type {
  PayrollHistoryItem,
  PayrollHistoryLineItems,
  PayrollHistoryDepartment,
  PayrollLineItemDataWithStatus,
} from 'src/pages/admin/payroll/types';

import _ from 'lodash';
import { useMemo, useState, useEffect, useCallback } from 'react';

import {
  Box,
  Chip,
  alpha,
  Table,
  Button,
  Divider,
  TableRow,
  TableBody,
  TableCell,
  Typography,
} from '@mui/material';

import { useRouter } from 'src/routes/hooks';

import { useSelector } from 'src/redux/store';
import { selectCurrentCompanyId } from 'src/redux/slice/selectors';
import { useGetPayrollHistoryQuery } from 'src/pages/admin/payroll/api';

import { Scrollbar } from 'src/components/scrollbar';
import { EmptyContent } from 'src/components/empty-content';
import { TablePaginationCustom } from 'src/components/table';
import { TableHeadCustom } from 'src/components/table/table-head-custom';

import PayrollSearchBar from '../components/PayrollSearchBar';

const TABLE_HEAD_CELLS = [
  { id: 'id', label: 'ID', width: 120 },
  { id: 'date', label: 'Check Date', width: 140 },
  { id: 'people', label: 'People Paid', width: 120 },
  { id: 'taxes', label: 'Total Taxes', width: 120 },
  { id: 'total', label: 'Total', width: 120 },
  { id: 'status', label: 'Status', width: 140 },
  { id: 'actions', label: 'Actions', width: 100 },
];

export default function PayrollHistory() {
  const [searchTerm, setSearchTerm] = useState('');
  const [page, setPage] = useState(1);
  const [rowsPerPage, setRowsPerPage] = useState(5);
  const [batchPage, setBatchPage] = useState(1);
  const [allPayrolls, setAllPayrolls] = useState<PayrollHistoryItem[]>([]);
  const router = useRouter();

  const currentCompanyId = useSelector(selectCurrentCompanyId);

  const queryParams = useMemo(
    () => ({
      companyId: currentCompanyId || 0,
      page: batchPage,
      limit: 25,
      search: searchTerm || undefined,
    }),
    [currentCompanyId, batchPage, searchTerm]
  );

  const { data: payrollHistoryResponse, isLoading } = useGetPayrollHistoryQuery(queryParams, {
    skip: !currentCompanyId,
    refetchOnMountOrArgChange: true,
  });

  const countPaidLineItems = (lineItems: PayrollHistoryLineItems): number => {
    const allItems = _.flatMap(lineItems.department_totals, (dept: PayrollHistoryDepartment) => {
      if (!dept.payroll_line_items) return [];
      return _.flatMap(_.values(dept.payroll_line_items) as PayrollLineItemDataWithStatus[][]);
    });
    return _.filter(allItems, (item) => item.paid_status === 'paid' || item.paid === true).length;
  };

  useEffect(() => {
    const payrollHistory = payrollHistoryResponse || [];
    if (batchPage === 1) {
      setAllPayrolls(payrollHistory);
    } else if (payrollHistory.length > 0) {
      setAllPayrolls((prev) => {
        const existingIds = new Set(prev.map((p) => p.id));
        const newPayrolls = payrollHistory.filter((p) => !existingIds.has(p.id));
        return [...prev, ...newPayrolls];
      });
    }
  }, [payrollHistoryResponse, batchPage]);

  const countTotalPayees = (lineItems?: PayrollHistoryLineItems): number => {
    if (!lineItems?.department_totals) return 0;
    const allItems = _.flatMap(lineItems.department_totals, (dept: PayrollHistoryDepartment) => {
      if (!dept.payroll_line_items) return [];
      return _.flatMap(_.values(dept.payroll_line_items) as PayrollLineItemDataWithStatus[][]);
    });
    return allItems.length;
  };

  const transformedPayments = _.map(allPayrolls, (payroll: PayrollHistoryItem) => {
    const lineItems = payroll.line_items as unknown as PayrollHistoryLineItems | undefined;
    const paidCount = lineItems?.department_totals ? countPaidLineItems(lineItems) : 0;

    return {
      id: payroll.id.toString(),
      date: new Date(payroll.run_date).toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
      }),
      people: `${paidCount}/${countTotalPayees(lineItems)}`,
      taxes: Number.parseFloat(payroll.total_taxes),
      total: Number.parseFloat(payroll.total_net_pay),
      status: payroll.status as 'completed' | 'pending' | 'failed',
    };
  });

  const paginatedPayments = useMemo(() => {
    const startIndex = (page - 1) * rowsPerPage;
    const endIndex = startIndex + rowsPerPage;
    return transformedPayments.slice(startIndex, endIndex);
  }, [transformedPayments, page, rowsPerPage]);

  const handlePageChange = useCallback(
    (event: unknown, newPage: number) => {
      const nextPage = newPage + 1;
      setPage(nextPage);

      const currentBatchEnd = batchPage * 25;
      const nextPageStart = (nextPage - 1) * rowsPerPage;

      if (nextPageStart >= currentBatchEnd && payrollHistoryResponse?.length === 25) {
        setBatchPage((prev) => prev + 1);
      }
    },
    [batchPage, rowsPerPage, payrollHistoryResponse?.length]
  );

  const handleRowsPerPageChange = useCallback((event: React.ChangeEvent<HTMLInputElement>) => {
    const value = Number.parseInt(event.target.value, 10);
    if (!Number.isNaN(value) && value > 0) {
      setRowsPerPage(value);
      setPage(1);
    }
  }, []);

  const handleSearchChange = useCallback((value: string) => {
    setSearchTerm(value);
    setPage(1);
    setBatchPage(1);
  }, []);

  const handleViewPayroll = (payrollId: string) => {
    router.push(`/payroll/history/${payrollId}`);
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'completed':
        return 'success';
      case 'pending':
        return 'warning';
      case 'failed':
        return 'error';
      default:
        return 'default';
    }
  };

  const renderTableContent = () => {
    if (isLoading) {
      return (
        <TableRow>
          <TableCell colSpan={7} sx={{ p: 0, border: 'none' }}>
            <EmptyContent filled title="Loading..." sx={{ py: 10 }} />
          </TableCell>
        </TableRow>
      );
    }

    if (paginatedPayments.length === 0) {
      return (
        <TableRow>
          <TableCell colSpan={7} sx={{ p: 0, border: 'none' }}>
            <EmptyContent filled title="No payroll history found" sx={{ py: 10 }} />
          </TableCell>
        </TableRow>
      );
    }

    return _.map(paginatedPayments, (p) => (
      <TableRow
        key={p.id}
        sx={{
          '&:hover': {
            bgcolor: (theme) => alpha(theme.palette.primary.main, 0.04),
          },
        }}
      >
        <TableCell padding="normal">
          <Typography variant="subtitle2" fontWeight={600}>
            {p.id}
          </Typography>
        </TableCell>
        <TableCell>
          <Typography variant="body2">{p.date}</Typography>
        </TableCell>
        <TableCell>
          <Typography variant="body2" fontWeight={500}>
            {p.people}
          </Typography>
        </TableCell>
        <TableCell>
          <Typography variant="body2" fontWeight={500}>
            ${p.taxes.toLocaleString()}
          </Typography>
        </TableCell>
        <TableCell>
          <Typography variant="body2" fontWeight={500}>
            ${p.total.toLocaleString()}
          </Typography>
        </TableCell>
        <TableCell>
          <Chip
            label={_.startCase(p.status)}
            size="small"
            color={getStatusColor(p.status)}
            variant="filled"
          />
        </TableCell>
        <TableCell>
          <Button variant="outlined" size="small" onClick={() => handleViewPayroll(p.id)}>
            View
          </Button>
        </TableCell>
      </TableRow>
    ));
  };

  return (
    <>
      <Box
        sx={{
          p: 2.5,
          gap: 2,
          display: 'flex',
          pr: { xs: 2.5, md: 1 },
          flexDirection: { xs: 'column', md: 'row' },
          alignItems: { xs: 'flex-end', md: 'center' },
        }}
      >
        <Box
          sx={{
            gap: 2,
            width: 1,
            flexGrow: 1,
            display: 'flex',
            alignItems: 'center',
          }}
        >
          <PayrollSearchBar
            searchValue={searchTerm}
            onSearchChange={handleSearchChange}
            placeholder="Search by ID, Date, or Status"
          />
        </Box>
      </Box>

      <Box sx={{ position: 'relative' }}>
        <Scrollbar sx={{ maxHeight: 310 }}>
          <Table sx={{ minWidth: 960 }} stickyHeader>
            <TableHeadCustom
              headCells={TABLE_HEAD_CELLS}
              sx={{ bgcolor: (theme) => alpha(theme.palette.grey[500], 0.04) }}
            />
            <TableBody>{renderTableContent()}</TableBody>
          </Table>
        </Scrollbar>
        <Divider sx={{ borderStyle: 'dashed', my: 2 }} />
        <TablePaginationCustom
          page={page - 1}
          count={transformedPayments.length}
          rowsPerPage={rowsPerPage}
          onPageChange={handlePageChange}
          onRowsPerPageChange={handleRowsPerPageChange}
          rowsPerPageOptions={[5, 10, 25, 50]}
        />
      </Box>
    </>
  );
}
