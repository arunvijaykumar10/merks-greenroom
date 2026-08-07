import type { PayrollThirdParty } from 'src/pages/admin/payroll/types';

import _ from 'lodash';
import { useState } from 'react';

import { PayrollBaseTable } from '../../components';
import { VendorsTableTabs } from './VendorsTableTabs';
import { PayrollVendorsTableRow } from './PayrollVendorsTableRow';

interface PayrollVendorsTableProps {
  data: PayrollThirdParty[];
  companyId: number;
  payrollRunId: number;
  expanded: Record<number, boolean>;
  loadingRows: Set<number>;
  onToggleExpand: (id: number) => void;
  onUpdateAmount: (vendorId: number, amount: number) => void;
  onUpdatePercentage: (vendorId: number, percentage: number) => void;
  classCode: string;
  searchValue?: string;
  onSearchChange?: (value: string) => void;
  selected: string[];
  onSelectRow: (id: string) => void;
  onSelectAllRows: (checked: boolean, currentPageVendors: PayrollThirdParty[]) => void;
  onConfirmDelete: () => void;
  pagination?: {
    current_page: number;
    total_pages: number;
    total: number;
    limit: number;
    has_next: boolean;
    has_prev: boolean;
  };
  tabCounts?: {
    all: number;
    vendor: number;
    contractor: number;
    agent: number;
    manager: number;
    child_trust: number;
  };
  onPageChange?: (event: unknown, newPage: number) => void;
  onRowsPerPageChange?: (event: React.ChangeEvent<HTMLInputElement>) => void;
  onSort?: (sortBy: string) => void;
  sortBy?: string;
  sortDirection?: 'asc' | 'desc';
  page?: number;
  rowsPerPage?: number;
  totalCount?: number;
  filterType?: string;
  onFilterTypeChange?: (event: React.SyntheticEvent, newValue: string) => void;
  loading?: boolean;
}

export const PayrollVendorsTable = ({
  data: allThirdParties,
  companyId,
  payrollRunId,
  expanded,
  loadingRows,
  onToggleExpand,
  onUpdateAmount,
  onUpdatePercentage,
  classCode,
  searchValue = '',
  onSearchChange,
  selected,
  onSelectRow,
  onSelectAllRows,
  onConfirmDelete,
  pagination,
  tabCounts,
  onPageChange,
  onRowsPerPageChange,
  onSort,
  sortBy,
  sortDirection,
  page = 1,
  rowsPerPage = 25,
  totalCount = 0,
  filterType = 'all',
  onFilterTypeChange,
  loading = false,
}: PayrollVendorsTableProps) => {
  const [vendorType, setVendorType] = useState(filterType);

  const handleRowsPerPageChange = (newRowsPerPage: number) => {
    const event = {
      target: { value: newRowsPerPage.toString() },
    } as React.ChangeEvent<HTMLInputElement>;
    onRowsPerPageChange?.(event);
  };

  const handlePageChange = (newPage: number) => {
    onPageChange?.(null, newPage);
  };

  const headCells = [
    { id: 'name', label: 'Name', align: 'left' as const, sortable: false },
    { id: 'totalPay', label: 'Total Pay', align: 'left' as const, sortable: false },
    { id: 'reimbursements', label: 'Reimbursements', align: 'center' as const, width: 300 },
  ];

  const handleFilterVendorType = (event: React.SyntheticEvent, newValue: string) => {
    setVendorType(newValue);
    onFilterTypeChange?.(event, newValue);
  };

  const handleSelectAllRows = () => {
    const isAllSelected = selected.length === allThirdParties.length;
    onSelectAllRows(!isAllSelected, allThirdParties);
  };

  const handleConfirmDelete = () => {
    if (selected.length > 0) {
      onConfirmDelete();
    }
  };

  const getTitle = () => {
    if (tabCounts) {
      switch (vendorType) {
        case 'vendor':
          return `Vendors (${tabCounts.vendor})`;
        case 'contractor':
          return `Contractors (${tabCounts.contractor})`;
        case 'agent':
          return `Agents (${tabCounts.agent})`;
        case 'manager':
          return `Managers (${tabCounts.manager})`;
        case 'child_trust':
          return `Child Trust (${tabCounts.child_trust})`;
        default:
          return `All Third Parties (${tabCounts.all})`;
      }
    }
    return `All Third Parties (${pagination?.total || 0})`;
  };

  return (
    <PayrollBaseTable
      title={getTitle()}
      rows={allThirdParties}
      headCells={headCells}
      emptyTitle="No records found"
      showExpandAll
      expanded={expanded}
      onToggleExpand={onToggleExpand}
      showPagination={!!pagination}
      pagination={pagination}
      onPageChange={handlePageChange}
      onRowsPerPageChange={handleRowsPerPageChange}
      renderRow={(row: PayrollThirdParty) => (
        <PayrollVendorsTableRow
          key={row.id}
          row={row}
          selected={_.includes(selected, String(row.id))}
          isExpanded={expanded[row.id] || false}
          onSelectRow={() => onSelectRow(String(row.id))}
          onToggleExpand={onToggleExpand}
          onUpdateAmount={onUpdateAmount}
          onUpdatePercentage={onUpdatePercentage}
          classCode={classCode}
          isLoading={loadingRows.has(row.id)}
          companyId={companyId}
          payrollRunId={payrollRunId}
        />
      )}
      onDeleteSelected={handleConfirmDelete}
      selectedIds={selected}
      onSelectAllRows={handleSelectAllRows}
      searchValue={searchValue}
      onSearchChange={onSearchChange}
      searchPlaceholder="Search vendors & contractors by name"
      tabs={
        <VendorsTableTabs
          vendorType={vendorType}
          allVendors={allThirdParties}
          onFilterVendorType={handleFilterVendorType}
          tabCounts={tabCounts}
        />
      }
    />
  );
};
