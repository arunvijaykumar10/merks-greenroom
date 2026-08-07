import type { AllPayrollRunsResponse } from 'src/pages/super-admin/payrolls/types';

import _ from 'lodash';
import { useMemo, useCallback } from 'react';

import { Paper, Table, TableBody, TableContainer } from '@mui/material';

import { TablePaginationCustom } from 'src/components/table';

import { SuperAdminPayrollFilters } from './SuperAdminPayrollFilters';
import { SuperAdminPayrollTableRow } from './SuperAdminPayrollTableRow';
import { SuperAdminPayrollStatusTabs } from './SuperAdminPayrollStatusTabs';
import { SuperAdminPayrollTableHeader } from './SuperAdminPayrollTableHeader';
import { SuperAdminPayrollTableStates } from './SuperAdminPayrollTableStates';

import type { TabValue } from '../types';

interface SuperAdminPayrollTableProps {
  data: AllPayrollRunsResponse;
  isLoading?: boolean;
  searchValue: string;
  onSearchChange: (value: string) => void;
  onStatusChange: (status: string) => void;
  onSort: (sortBy: string) => void;
  onPageChange: (page: number) => void;
  onRowsPerPageChange: (rowsPerPage: number) => void;
  onFilterChange: (filters: Record<string, string>) => void;
  statusValue: string;
  sortBy: string;
  derived: {
    statusValue: string;
    sortBy: string;
    sortDirection: 'asc' | 'desc';
    page: number;
    rowsPerPage: number;
  };
  page: number;
  rowsPerPage: number;
  totalCount: number;
}

export function SuperAdminPayrollTable({
  data,
  isLoading = false,
  searchValue,
  onSearchChange,
  onStatusChange,
  onSort,
  onPageChange,
  onRowsPerPageChange,
  onFilterChange,
  statusValue,
  sortBy,
  derived,
  page,
  rowsPerPage,
  totalCount,
}: Readonly<SuperAdminPayrollTableProps>) {
  const flattenedData = useMemo(
    () =>
      _.flatMap(data, (companyData) => {
        const nonDraftPayrolls = _.filter(
          companyData.payroll_runs,
          (payroll) => payroll.status !== 'draft'
        );
        return _.map(nonDraftPayrolls, (payroll, index) => ({
          company: companyData.company,
          payroll,
          isFirstRow: index === 0,
          companyRowSpan: nonDraftPayrolls.length,
        }));
      }),
    [data]
  );

  const counts = useMemo(() => {
    const statusCounts = {
      all: flattenedData.length,
      pending: 0,
      approved: 0,
      partially_paid: 0,
      completed: 0,
    };

    flattenedData.forEach((item) => {
      if (item.payroll.status === 'processing') {
        statusCounts.approved++;
      } else if (item.payroll.status === 'paid') {
        statusCounts.completed++;
      } else if (item.payroll.status in statusCounts) {
        statusCounts[item.payroll.status as keyof typeof statusCounts]++;
      }
    });

    return statusCounts;
  }, [flattenedData]);

  const filterByTab = useCallback(
    (items: typeof flattenedData) => {
      if (statusValue === 'all') return items;
      return items.filter((item) => {
        if (statusValue === 'approved') return item.payroll.status === 'processing';
        if (statusValue === 'completed') return item.payroll.status === 'paid';
        return item.payroll.status === statusValue;
      });
    },
    [statusValue]
  );

  const updateCompanyRowSpans = useCallback(
    (items: typeof flattenedData, startIndex: number, endIndex: number, rowSpan: number) => {
      for (let j = startIndex; j < endIndex; j++) {
        items[j] = { ...items[j], companyRowSpan: rowSpan, isFirstRow: j === startIndex };
      }
    },
    []
  );

  const recalculateRowSpans = useCallback(
    (filtered: typeof flattenedData) => {
      const result: typeof flattenedData = [...filtered];
      let currentCompanyId = null;
      let companyRowSpan = 0;
      let companyStartIndex = 0;

      for (let i = 0; i < filtered.length; i++) {
        if (filtered[i].company.id === currentCompanyId) {
          companyRowSpan++;
        } else {
          if (currentCompanyId !== null) {
            updateCompanyRowSpans(result, companyStartIndex, i, companyRowSpan);
          }
          currentCompanyId = filtered[i].company.id;
          companyStartIndex = i;
          companyRowSpan = 1;
        }
      }

      if (currentCompanyId !== null) {
        updateCompanyRowSpans(result, companyStartIndex, filtered.length, companyRowSpan);
      }

      return result;
    },
    [updateCompanyRowSpans]
  );

  const filteredData = useMemo(() => {
    const filtered = filterByTab(flattenedData);
    return recalculateRowSpans(filtered);
  }, [flattenedData, filterByTab, recalculateRowSpans]);

  const handleFilterChange = useCallback(
    (filters: Record<string, string>) => {
      onFilterChange(filters);
    },
    [onFilterChange]
  );

  const handleSearchChange = useCallback(
    (value: string) => {
      onSearchChange(value);
    },
    [onSearchChange]
  );

  const handleTabChange = useCallback(
    (newTab: TabValue) => {
      onStatusChange(newTab);
    },
    [onStatusChange]
  );

  const handleRowsPerPageChange = useCallback(
    (event: React.ChangeEvent<HTMLInputElement>) => {
      onRowsPerPageChange(Number.parseInt(event.target.value, 10));
    },
    [onRowsPerPageChange]
  );

  const handlePageChange = useCallback(
    (_event: React.MouseEvent<HTMLButtonElement> | null, newPage: number) => {
      onPageChange(newPage);
    },
    [onPageChange]
  );

  const notFound = !isLoading && filteredData.length === 0;

  return (
    <Paper sx={{ boxShadow: 3, borderRadius: 2, overflow: 'hidden' }}>
      <SuperAdminPayrollStatusTabs
        activeTab={statusValue as TabValue}
        onTabChange={handleTabChange}
        counts={counts}
      />

      <SuperAdminPayrollFilters
        searchValue={searchValue}
        onSearchChange={handleSearchChange}
        tableData={flattenedData}
        onFilterChange={handleFilterChange}
        onClearFilters={() => handleFilterChange({})}
      />

      <TableContainer sx={{ maxHeight: 450 }}>
        <Table stickyHeader>
          <SuperAdminPayrollTableHeader
            onSort={onSort}
            sortConfig={{ key: sortBy, direction: derived.sortDirection }}
          />
          <TableBody>
            <SuperAdminPayrollTableStates
              isLoading={isLoading}
              isEmpty={notFound}
              activeTab={statusValue as TabValue}
            />
            {!isLoading &&
              filteredData.map((item) => (
                <SuperAdminPayrollTableRow
                  key={`${item.company.id}-${item.payroll.id}`}
                  company={item.company}
                  payroll={item.payroll}
                  isFirstRow={item.isFirstRow}
                  companyRowSpan={item.companyRowSpan}
                />
              ))}
          </TableBody>
        </Table>
      </TableContainer>

      <TablePaginationCustom
        page={page}
        count={totalCount}
        rowsPerPage={rowsPerPage}
        onPageChange={handlePageChange}
        onRowsPerPageChange={handleRowsPerPageChange}
      />
    </Paper>
  );
}
