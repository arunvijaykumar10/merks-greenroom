import type { PayrollLineItemDataWithStatus } from 'src/pages/admin/payroll/types';

import _ from 'lodash';
import { useMemo } from 'react';

import {
  Box,
  Table,
  TableRow,
  TableBody,
  TableCell,
  TableHead,
  Typography,
  TableContainer,
} from '@mui/material';

import { fCurrency } from 'src/utils/format-number';

import { Label } from 'src/components/label';
import { TablePaginationCustom } from 'src/components/table';

interface PayeeHistoryDetailTableViewProps {
  lineItems: PayrollLineItemDataWithStatus[];
  page: number;
  rowsPerPage: number;
  onPageChange: (event: unknown, newPage: number) => void;
  onRowsPerPageChange: (event: React.ChangeEvent<HTMLInputElement>) => void;
}

export function PayeeHistoryDetailTableView({
  lineItems,
  page,
  rowsPerPage,
  onPageChange,
  onRowsPerPageChange,
}: Readonly<PayeeHistoryDetailTableViewProps>) {
  const paginatedLineItems = useMemo(() => {
    const startIndex = (page - 1) * rowsPerPage;
    const endIndex = startIndex + rowsPerPage;
    return lineItems.slice(startIndex, endIndex);
  }, [lineItems, page, rowsPerPage]);

  return (
    <Box>
      <TableContainer sx={{ maxHeight: 320, overflow: 'auto' }}>
        <Table sx={{ minWidth: 800 }} stickyHeader>
          <TableHead>
            <TableRow>
              <TableCell>Payee</TableCell>
              <TableCell>Payee Type</TableCell>
              <TableCell>Department</TableCell>
              <TableCell>Job Title</TableCell>
              <TableCell align="right">Gross Wages</TableCell>
              <TableCell align="right">Taxes</TableCell>
              <TableCell align="right">Deductions</TableCell>
              <TableCell align="right">Net Pay</TableCell>
              <TableCell align="center">Paid Status</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {paginatedLineItems.length > 0 ? (
              _.map(paginatedLineItems, (lineItem) => (
                <TableRow key={lineItem.id}>
                  <TableCell>
                    <Typography variant="subtitle2">{lineItem.full_name}</Typography>
                    {lineItem.company_name && lineItem.payee_type === 'loanout' && (
                      <Typography variant="body2" color="text.secondary">
                        {lineItem.company_name}
                      </Typography>
                    )}
                  </TableCell>
                  <TableCell>
                    <Label color="info">
                      {_.startCase(lineItem.third_party_type || lineItem.payee_type)}
                    </Label>
                  </TableCell>
                  <TableCell>
                    <Typography variant="body2">{lineItem.department || 'N/A'}</Typography>
                  </TableCell>
                  <TableCell>
                    <Typography variant="body2">{lineItem.job_title || 'N/A'}</Typography>
                  </TableCell>
                  <TableCell align="right">
                    <Typography variant="body2">{fCurrency(lineItem.wages?.total || 0)}</Typography>
                  </TableCell>
                  <TableCell align="right">
                    <Typography variant="body2">{fCurrency(lineItem.taxes?.total || 0)}</Typography>
                  </TableCell>
                  <TableCell align="right">
                    <Typography variant="body2">
                      {fCurrency(lineItem.deductions?.total || 0)}
                    </Typography>
                  </TableCell>
                  <TableCell align="right">
                    <Typography variant="body2" fontWeight={600}>
                      {fCurrency(lineItem.net_pay || 0)}
                    </Typography>
                  </TableCell>
                  <TableCell align="center">
                    <Typography
                      variant="body2"
                      sx={{
                        color: lineItem.paid === true ? 'success.main' : 'warning.main',
                      }}
                    >
                      {lineItem.paid ? 'Paid' : 'Pending'}
                    </Typography>
                  </TableCell>
                </TableRow>
              ))
            ) : (
              <TableRow>
                <TableCell colSpan={8} align="center">
                  <Typography variant="body2" color="text.secondary">
                    No line items available
                  </Typography>
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </TableContainer>
      <Box
        sx={{ p: 3, pt: 2, position: 'sticky', bottom: 0, bgcolor: 'background.paper', zIndex: 1 }}
      >
        <TablePaginationCustom
          page={page - 1}
          count={lineItems.length}
          rowsPerPage={rowsPerPage}
          onPageChange={onPageChange}
          onRowsPerPageChange={onRowsPerPageChange}
          rowsPerPageOptions={[5, 10, 25, 50]}
        />
      </Box>
    </Box>
  );
}
