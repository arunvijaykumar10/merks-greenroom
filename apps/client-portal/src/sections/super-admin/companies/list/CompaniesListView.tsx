import type { Dayjs } from 'dayjs';
import type { TableHeadCellProps } from 'src/components/table';

import _ from 'lodash';
import dayjs from 'dayjs';
import { varAlpha } from 'minimal-shared/utils';
import { useSetState } from 'minimal-shared/hooks';
import { useMemo, useState, useEffect, useCallback } from 'react';

import { Box, Tab, Card, Tabs, Table, TableBody } from '@mui/material';

import useNotificationCable from 'src/hooks/useNotificationCable';

import { fIsAfter } from 'src/utils/format-time';
import { STATUS_OPTIONS, getStatusColor } from 'src/utils/company-status';

import { useListCompaniesQuery } from 'src/pages/common/companies/api';

import { Label } from 'src/components/label';
import { Scrollbar } from 'src/components/scrollbar';
import { TableNoData, TableHeadCustom, TablePaginationCustom } from 'src/components/table';

import { useAuthContext } from 'src/auth/hooks';

import CompaniesTableRow from './CompaniesTableRow';
import { CompaniesTableToolbar } from './CompaniesTableToolbar';
import { CompaniesTableFiltersResult } from './CompaniesTableFilterResult';

interface TableFilters {
  name: string;
  status: string;
  startDate: Dayjs | null;
  endDate: Dayjs | null;
}

interface SortState {
  orderBy: string;
  order: 'asc' | 'desc';
}

const TABLE_HEAD: TableHeadCellProps[] = [
  { id: 'id', label: '' },
  { id: 'name', label: 'Company Name' },
  { id: 'type', label: 'Company Type', align: 'center' },
  { id: 'createdAt', label: 'Created Date' },
  { id: 'submittedAt', label: 'Submitted Date' },
  { id: 'reviewedAt', label: 'Reviewed Date' },
  { id: 'updatedAt', label: 'Last Updated' },
  { id: 'status', label: 'Status' },
];

const CompaniesListView = () => {
  const { user } = useAuthContext();

  const [page, setPage] = useState(1);
  const [rowsPerPage, setRowsPerPage] = useState(5);
  const [batchPage, setBatchPage] = useState(1);
  const [allCompanies, setAllCompanies] = useState<any[]>([]);
  const [sortState, setSortState] = useState<SortState>({ orderBy: 'reviewedAt', order: 'desc' });

  const filters = useSetState<TableFilters>({
    name: '',
    status: 'all',
    startDate: null,
    endDate: null,
  });
  const { state: currentFilters, setState: updateFilters } = filters;

  const queryParams = useMemo(
    () => ({
      page: batchPage,
      limit: 25,
      name: currentFilters.name || undefined,
    }),
    [batchPage, currentFilters.name]
  );

  const { data: companiesResponse, refetch: fetchCompanies } = useListCompaniesQuery(queryParams);

  // Accumulate companies from multiple batches
  useEffect(() => {
    if (companiesResponse?.companies) {
      if (batchPage === 1) {
        // First batch replaces the whole list
        setAllCompanies(companiesResponse.companies);
      } else {
        // Append only new companies
        setAllCompanies((prev) => {
          const existingIds = new Set(prev.map((c) => c.id));
          const newCompanies = companiesResponse.companies.filter((c) => !existingIds.has(c.id));
          return [...prev, ...newCompanies];
        });
      }
    }
  }, [companiesResponse, batchPage]);

  const userId = user?.user.id;

  useNotificationCable(userId, () => {
    fetchCompanies();
  });

  const handleClearFilters = useCallback(() => {
    updateFilters({ name: '', status: 'all', startDate: null, endDate: null });
    setBatchPage(1);
    setPage(1);
    fetchCompanies();
  }, [updateFilters, fetchCompanies]);

  const tableData = _.map(allCompanies, (company: any) => {
    const isSuspended = company.suspended === true || company.suspended === 'true';
    const status = isSuspended
      ? 'deactivated'
      : company?.company_review?.status || company?.review_status || 'draft';

    return {
      id: company.id,
      name: company.name,
      code: company.code,
      type: company.company_type,
      status,
      suspended: isSuspended,
      submittedAt: company.submitted_at ? dayjs(company.submitted_at) : null,
      reviewedAt: company.reviewed_at ? dayjs(company.reviewed_at) : null,
      createdAt: company.created_at ? dayjs(company.created_at) : null,
      updatedAt: company.updated_at ? dayjs(company.updated_at) : null,
    };
  });

  const dateError = Boolean(
    currentFilters.startDate &&
    currentFilters.endDate &&
    fIsAfter(currentFilters.startDate, currentFilters.endDate)
  );

  const handleSort = useCallback((property: string) => {
    setSortState((prev) => ({
      orderBy: property,
      order: prev.orderBy === property && prev.order === 'desc' ? 'asc' : 'desc',
    }));
  }, []);

  const dataFiltered = useMemo(() => {
    const filtered =
      currentFilters.status === 'all'
        ? tableData
        : tableData.filter((company) => company.status === currentFilters.status);

    return _.orderBy(filtered, [sortState.orderBy], [sortState.order]);
  }, [tableData, currentFilters.status, sortState]);

  const startIndex = (page - 1) * rowsPerPage;
  const endIndex = startIndex + rowsPerPage;
  const paginatedData = dataFiltered.slice(startIndex, endIndex);

  const pagination = companiesResponse?.pagination;
  const displayCount =
    currentFilters.status === 'all' ? pagination?.count || 0 : dataFiltered.length;

  const canReset =
    !!currentFilters.name ||
    currentFilters.status !== 'all' ||
    !!currentFilters.startDate ||
    !!currentFilters.endDate;

  const handleFilterStatus = useCallback(
    (event: React.SyntheticEvent, newValue: string) => {
      setPage(1);
      updateFilters({ ...currentFilters, status: newValue });
    },
    [updateFilters, currentFilters]
  );

  const handlePageChange = useCallback(
    (event: unknown, newPage: number) => {
      const nextPage = newPage + 1;
      setPage(nextPage);

      const currentBatchEnd = batchPage * 25;
      const nextPageStart = (nextPage - 1) * rowsPerPage;

      if (nextPageStart >= currentBatchEnd && pagination?.has_next) {
        setBatchPage((prev) => prev + 1);
      }
    },
    [batchPage, rowsPerPage, pagination?.has_next]
  );

  const handleRowsPerPageChange = useCallback((event: React.ChangeEvent<HTMLInputElement>) => {
    setRowsPerPage(Number.parseInt(event.target.value, 10));
    setPage(1);
  }, []);

  const notFound = (!dataFiltered.length && canReset) || !dataFiltered.length;

  return (
    <Card sx={{ m: 3 }}>
      <Tabs
        value={currentFilters.status}
        onChange={handleFilterStatus}
        sx={[
          (theme) => ({
            px: 2.5,
            boxShadow: `inset 0 -2px 0 0 ${varAlpha(theme.vars.palette.grey['500Channel'], 0.08)}`,
          }),
        ]}
      >
        {STATUS_OPTIONS.map((tab) => {
          const tabValue = tab.value;
          return (
            <Tab
              key={tabValue}
              iconPosition="end"
              value={tabValue}
              label={tab.label}
              icon={
                <Label
                  variant={
                    ((tabValue === 'all' || tabValue === currentFilters.status) && 'filled') ||
                    'soft'
                  }
                  color={getStatusColor(tabValue)}
                >
                  {tabValue === 'all'
                    ? tableData.length
                    : tableData.filter((company) => company?.status === tabValue).length}
                </Label>
              }
            />
          );
        })}
      </Tabs>
      <CompaniesTableToolbar
        filters={filters}
        onResetPage={handleClearFilters}
        dateError={dateError}
      />
      {canReset && (
        <CompaniesTableFiltersResult
          filters={filters}
          totalResults={dataFiltered.length}
          onResetPage={handleClearFilters}
          sx={{ p: 2.5 }}
        />
      )}
      <Box sx={{ position: 'relative' }}>
        <Scrollbar>
          <Table sx={{ minWidth: 960 }}>
            <TableHeadCustom
              headCells={TABLE_HEAD}
              orderBy={sortState.orderBy}
              order={sortState.order}
              onSort={handleSort}
            />
            <TableBody>
              {_.map(paginatedData, (row) => (
                <CompaniesTableRow key={row.id} row={row} />
              ))}
              <TableNoData notFound={notFound} />
            </TableBody>
          </Table>
        </Scrollbar>
      </Box>
      <TablePaginationCustom
        page={page - 1}
        count={displayCount}
        rowsPerPage={rowsPerPage}
        onPageChange={handlePageChange}
        onRowsPerPageChange={handleRowsPerPageChange}
        rowsPerPageOptions={[5, 10, 25]}
      />
    </Card>
  );
};

export default CompaniesListView;
