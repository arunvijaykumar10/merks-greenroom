import type { TableHeadCellProps } from 'src/components/table';
import type { PayrollPaymentRates, PayrollLineItemEmployee } from 'src/pages/admin/payroll/types';

import _ from 'lodash';
import { useMemo, useState } from 'react';

import { Button, useTheme, useMediaQuery } from '@mui/material';

import { useDeleteEmployeesFromPayrollMutation } from 'src/pages/admin/payroll/api';

import { ConfirmDialog } from 'src/components/custom-dialog';

import { PayrollBaseTable } from '../../components';
import { PayrollEmployeeTableRow } from './PayrollEmployeeTableRow';

interface CreateColumnProps {
  id: string;
  label: string;
  align: 'left' | 'center';
  mobileWidth: number;
  expandedWidth: number;
  defaultWidth: string;
  isMobile: boolean;
  hasExpanded: boolean;
}

const createColumn = ({
  id,
  label,
  align,
  mobileWidth,
  expandedWidth,
  defaultWidth,
  isMobile,
  hasExpanded,
}: CreateColumnProps): TableHeadCellProps => {
  const getWidth = () => {
    if (isMobile) return mobileWidth;
    if (hasExpanded) return expandedWidth;
    return defaultWidth;
  };

  return {
    id,
    label,
    align,
    width: getWidth(),
    sx: { whiteSpace: 'nowrap', fontWeight: 600 },
  };
};

const getTableHead = (hasExpanded: boolean, isMobile: boolean): TableHeadCellProps[] => [
  createColumn({
    id: 'name',
    label: 'Name',
    align: 'left',
    mobileWidth: 180,
    expandedWidth: 220,
    defaultWidth: '22%',
    isMobile,
    hasExpanded,
  }),
  createColumn({
    id: 'rate',
    label: 'Rate',
    align: 'left',
    mobileWidth: 140,
    expandedWidth: 160,
    defaultWidth: '14%',
    isMobile,
    hasExpanded,
  }),
  createColumn({
    id: 'hours',
    label: 'Hour(s) Worked',
    align: 'left',
    mobileWidth: 150,
    expandedWidth: 170,
    defaultWidth: '14%',
    isMobile,
    hasExpanded,
  }),
  createColumn({
    id: 'increments',
    label: 'Increments',
    align: 'center',
    mobileWidth: 120,
    expandedWidth: 140,
    defaultWidth: '14%',
    isMobile,
    hasExpanded,
  }),
  createColumn({
    id: 'totalGrossWages',
    label: 'Total Gross Wages',
    align: 'center',
    mobileWidth: 140,
    expandedWidth: 160,
    defaultWidth: '16%',
    isMobile,
    hasExpanded,
  }),
  createColumn({
    id: 'deductions',
    label: 'Deductions',
    align: 'center',
    mobileWidth: 120,
    expandedWidth: 140,
    defaultWidth: '14%',
    isMobile,
    hasExpanded,
  }),
  createColumn({
    id: 'allowances',
    label: 'Allowances',
    align: 'center',
    mobileWidth: 120,
    expandedWidth: 140,
    defaultWidth: '14%',
    isMobile,
    hasExpanded,
  }),
  createColumn({
    id: 'reimbursements',
    label: 'Reimbursements',
    align: 'center',
    mobileWidth: 140,
    expandedWidth: 160,
    defaultWidth: '16%',
    isMobile,
    hasExpanded,
  }),
  createColumn({
    id: 'totalReimbAllowances',
    label: 'Total Reimb & Allowances',
    align: 'center',
    mobileWidth: 160,
    expandedWidth: 180,
    defaultWidth: '18%',
    isMobile,
    hasExpanded,
  }),
];

interface PayrollEmployeeTableProps {
  rows: PayrollLineItemEmployee[];
  companyId: number;
  payrollRunId: number;
  expanded: Record<number, boolean>;
  loadingRows: Set<number>;
  onToggleExpand: (id: number) => void;
  onUpdateHours: (employeeId: number, hours: string) => Promise<void>;
  onUpdateRate: (employeeId: number, rate: PayrollPaymentRates) => Promise<void>;
  classCode: string;
  searchValue?: string;
  onSearchChange?: (value: string) => void;
  pagination?: {
    current_page: number;
    total_pages: number;
    total: number;
    limit: number;
    has_next: boolean;
    has_prev: boolean;
  };
  onPageChange?: (event: unknown, newPage: number) => void;
  onRowsPerPageChange?: (event: React.ChangeEvent<HTMLInputElement>) => void;
  onSort?: (sortBy: string) => void;
  page?: number;
  rowsPerPage?: number;
  totalCount?: number;
  sortBy?: string;
  sortDirection?: 'asc' | 'desc';
  loading?: boolean;
}

export const PayrollEmployeeTable = ({
  rows,
  companyId,
  payrollRunId,
  expanded,
  loadingRows,
  onToggleExpand,
  onUpdateHours,
  onUpdateRate,
  classCode,
  searchValue = '',
  onSearchChange,
  pagination,
  onPageChange,
  onRowsPerPageChange,
  onSort,
  page = 1,
  rowsPerPage = 25,
  totalCount = 0,
  sortBy,
  sortDirection,
  loading = false,
}: PayrollEmployeeTableProps) => {
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('md'));
  const isTablet = useMediaQuery(theme.breakpoints.down('lg'));
  const [deletePayeesFrom] = useDeleteEmployeesFromPayrollMutation();
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  const hasExpanded = _.some(_.values(expanded));

  const handlePageChange = (newPage: number) => {
    onPageChange?.(null, newPage);
  };

  const handleRowsPerPageChange = (newRowsPerPage: number) => {
    const event = {
      target: { value: newRowsPerPage.toString() },
    } as React.ChangeEvent<HTMLInputElement>;
    onRowsPerPageChange?.(event);
  };

  const getMinTableWidth = () => {
    if (isMobile) return 800;
    if (isTablet) return 960;
    return 1200;
  };

  const minTableWidth = getMinTableWidth();

  const handleDeleteSelected = async () => {
    if (!companyId || !payrollRunId || selectedIds.length === 0) return;

    try {
      const deletedUsers = _.chain(selectedIds)
        .map((id) => _.find(rows, (row) => _.toString(row.line_item_id) === id)?.employee_id)
        .compact()
        .value();

      await deletePayeesFrom({
        companyId,
        payrollRunId,
        user_ids: deletedUsers,
      });
      setSelectedIds([]);
      setConfirmOpen(false);
    } catch (error) {
      console.error('Failed to delete payees:', error);
    }
  };

  const handleSelectAllRows = (checked: boolean, ids: string[]) => {
    setSelectedIds(checked ? ids : []);
  };

  const handleSelectRow = (id: number) => {
    const idStr = String(id);
    const isCurrentlySelected = _.includes(selectedIds, idStr);
    const updatedIds = isCurrentlySelected
      ? _.filter(selectedIds, (selectedId) => selectedId !== idStr)
      : [...selectedIds, idStr];
    setSelectedIds(updatedIds);
  };

  const isDeleteDisabled = useMemo(() => rows.length <= 1, [rows.length]);

  const rowsWithId = _.map(rows, (row) => ({ ...row, id: row.line_item_id }));

  return (
    <>
      <PayrollBaseTable
        title="Employees"
        rows={rowsWithId}
        headCells={getTableHead(hasExpanded, isMobile)}
        showExpandAll
        expanded={expanded}
        onToggleExpand={onToggleExpand}
        renderRow={(row: PayrollLineItemEmployee) => (
          <PayrollEmployeeTableRow
            key={row.line_item_id}
            row={row}
            isExpanded={expanded[row.line_item_id] || false}
            onToggleExpand={() => onToggleExpand(row.line_item_id)}
            companyId={companyId}
            payrollRunId={payrollRunId}
            isSelected={_.includes(selectedIds, String(row.line_item_id))}
            onSelectRow={() => handleSelectRow(row.line_item_id)}
            onUpdateHours={onUpdateHours}
            onUpdateRate={onUpdateRate}
            classCode={classCode}
            isLoading={loadingRows.has(row.employee_id)}
          />
        )}
        onDeleteSelected={() => setConfirmOpen(true)}
        selectedIds={selectedIds}
        isDeleteDisabled={isDeleteDisabled || selectedIds.length === 0}
        onSelectAllRows={handleSelectAllRows}
        minTableWidth={minTableWidth}
        searchValue={searchValue}
        onSearchChange={onSearchChange}
        searchPlaceholder="Search employees by name"
        showPagination={!!pagination}
        pagination={pagination}
        onPageChange={handlePageChange}
        onRowsPerPageChange={handleRowsPerPageChange}
        onSort={onSort}
        sortBy={sortBy}
        sortDirection={sortDirection}
      />

      <ConfirmDialog
        open={confirmOpen}
        onClose={() => setConfirmOpen(false)}
        title="Delete Selected Items"
        content={`Are you sure you want to delete ${selectedIds.length} selected item${selectedIds.length > 1 ? 's' : ''}?`}
        action={
          <Button variant="contained" color="error" onClick={handleDeleteSelected}>
            Delete
          </Button>
        }
      />
    </>
  );
};
