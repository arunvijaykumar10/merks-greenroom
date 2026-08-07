import type { ChangeEvent } from 'react';
import type { Payee } from 'src/pages/admin/payees/types';

import { Box, Table, TableRow, TableBody, TableCell } from '@mui/material';

import { Scrollbar } from 'src/components/scrollbar';
import { EmptyContent } from 'src/components/empty-content';
import { TableSkeleton, TablePaginationCustom } from 'src/components/table';

import { PayeeTableRow } from './PayeeTableRow';
import { PayeeTableHeader } from './PayeeTableHeader';

interface SortConfig {
  key: string;
  direction: 'asc' | 'desc';
}

interface PayeesTableProps {
  payees: Payee[];
  onPageChange: (event: unknown, newPage: number) => void;
  onRowsPerPageChange: (event: ChangeEvent<HTMLInputElement>) => void;
  page: number;
  rowsPerPage: number;
  totalCount: number;
  sortConfig: SortConfig;
  onSort: (key: string) => void;
  selectedPayees: string[];
  onSelectPayee: (payeeId: string) => void;
  onSelectAllPayees: (checked: boolean, currentPagePayees: Payee[]) => void;
  loading?: boolean;
}

export function PayeesTable({
  payees,
  onPageChange,
  onRowsPerPageChange,
  page,
  rowsPerPage,
  totalCount,
  sortConfig,
  onSort,
  selectedPayees,
  onSelectPayee,
  onSelectAllPayees,
  loading = false,
}: Readonly<PayeesTableProps>) {
  const handleSelectAll = (checked: boolean) => {
    onSelectAllPayees(checked, payees);
  };

  const renderTableContent = () => {
    if (loading) {
      return <TableSkeleton rowCount={rowsPerPage} cellCount={8} />;
    }

    if (payees.length === 0) {
      return (
        <TableRow>
          <TableCell colSpan={8} sx={{ p: 0, border: 'none' }}>
            <EmptyContent filled title="No payees found" sx={{ py: 10 }} />
          </TableCell>
        </TableRow>
      );
    }

    return payees.map((payee: Payee) => {
      const isSelected = payee.id ? selectedPayees.includes(payee.id.toString()) : false;
      return (
        <PayeeTableRow
          key={payee.id}
          payee={payee}
          isSelected={isSelected}
          onSelect={onSelectPayee}
        />
      );
    });
  };

  return (
    <Box sx={{ position: 'relative' }}>
      <Scrollbar
        sx={{
          maxHeight: 500,
          overflowY: 'auto',
        }}
      >
        <Table sx={{ minWidth: { xs: 600, sm: 800, md: 960 }, maxHeight: '200px' }}>
          <PayeeTableHeader
            sortConfig={sortConfig}
            onSort={onSort}
            selectedCount={selectedPayees.length}
            totalCount={payees.length}
            onSelectAll={handleSelectAll}
          />
          <TableBody>{renderTableContent()}</TableBody>
        </Table>
      </Scrollbar>

      <TablePaginationCustom
        page={page - 1}
        count={totalCount}
        rowsPerPage={rowsPerPage}
        onPageChange={onPageChange}
        onRowsPerPageChange={onRowsPerPageChange}
        rowsPerPageOptions={[5, 10, 25, 50]}
      />
    </Box>
  );
}
