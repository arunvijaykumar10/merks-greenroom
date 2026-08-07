import type { ReactNode, ChangeEvent } from 'react';
import type { TableHeadCellProps } from 'src/components/table';

import _ from 'lodash';
import { useRef } from 'react';

import {
  Box,
  Table,
  Button,
  Tooltip,
  TableRow,
  TableBody,
  TableCell,
  IconButton,
  Typography,
  TableContainer,
} from '@mui/material';

import { Iconify } from 'src/components/iconify';
import { EmptyContent } from 'src/components/empty-content';
import { HorizontalScrollBar } from 'src/components/scrollbar';
import {
  TableSkeleton,
  TableHeadCustom,
  TableSelectedAction,
  TablePaginationCustom,
} from 'src/components/table';

import { useLayoutHeight } from '../../utils';
import PayrollSearchBar from '../../../components/PayrollSearchBar';

interface PayrollBaseTableProps<T> {
  title: string;
  rows: T[];
  headCells: TableHeadCellProps[];
  isLoading?: boolean;
  emptyTitle?: string;
  showExpandAll?: boolean;
  expanded?: Record<number, boolean>;
  onToggleExpand?: (id: number) => void;
  renderRow: (row: T, index: number) => ReactNode;
  onDeleteSelected?: () => void;
  selectedIds: string[];
  onSelectAllRows: (checked: boolean, ids: string[]) => void;
  minTableWidth?: number;
  showPagination?: boolean;
  pagination?: {
    current_page: number;
    total_pages: number;
    total: number;
    limit: number;
    has_next: boolean;
    has_prev: boolean;
  };
  onPageChange?: (page: number) => void;
  onRowsPerPageChange?: (rowsPerPage: number) => void;
  onSort?: (sortBy: string) => void;
  sortBy?: string;
  sortDirection?: 'asc' | 'desc';
  selectableRows?: T[];
  searchValue?: string;
  onSearchChange?: (value: string) => void;
  searchPlaceholder?: string;
  tabs?: ReactNode;
  isDeleteDisabled?: boolean;
}

export const PayrollBaseTable = <T extends { id?: number; line_item_id?: number }>({
  title,
  rows,
  headCells = [],
  isLoading = false,
  emptyTitle = 'No records found',
  showExpandAll = false,
  expanded = {},
  onToggleExpand,
  renderRow,
  onDeleteSelected,
  selectedIds,
  onSelectAllRows,
  minTableWidth = 960,
  showPagination = true,
  pagination,
  onPageChange,
  onRowsPerPageChange,
  onSort,
  sortBy,
  sortDirection,
  selectableRows,
  searchValue = '',
  onSearchChange,
  searchPlaceholder = 'Search by Name',
  tabs,
  isDeleteDisabled = false,
}: PayrollBaseTableProps<T>) => {
  const headerRef = useRef<HTMLDivElement>(null);
  const paginationRef = useRef<HTMLDivElement>(null);
  const tabsRef = useRef<HTMLDivElement>(null);

  const layoutHeight = useLayoutHeight({
    includeTableHeader: true,
    includeTablePagination: showPagination,
    includeTabs: Boolean(tabs),
    includeTableSelectedAction: true,
    headerRef,
    paginationRef,
    tabsRef,
  });

  const paginatedRows = rows; // Backend handles all pagination

  const handleExpandAll = () => {
    const visibleIds = _.map(paginatedRows, (row) => row.line_item_id || row.id!);
    const nonExpandedIds = _.filter(visibleIds, (id) => !expanded[id]);
    const expandedIds = _.filter(visibleIds, (id) => expanded[id]);
    _.forEach(visibleIds.length === expandedIds.length ? visibleIds : nonExpandedIds, (id) => {
      onToggleExpand?.(id);
    });
  };

  const expandAll =
    paginatedRows.length > 0 &&
    _.every(paginatedRows, (row) => expanded[row.line_item_id || row.id!]);

  const handlePageChange = (event: unknown, newPage: number) => {
    onPageChange?.(newPage);
  };

  const handleRowsPerPageChange = (event: ChangeEvent<HTMLInputElement>) => {
    const newRowsPerPage = Number.parseInt(event.target.value, 10);
    onRowsPerPageChange?.(newRowsPerPage);
  };

  const targetRows = selectableRows || rows;

  const selectedCount = _.filter(selectedIds, (id) =>
    _.some(targetRows, (row) => String(row.line_item_id || row.id) === id)
  ).length;

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', flex: 1, height: '100%' }}>
      {/* Fixed Header */}
      <Box
        ref={headerRef}
        data-testid="payroll-table-header"
        className="payroll-table-header"
        sx={{
          position: 'sticky',
          top: 0,
          zIndex: 100,
          bgcolor: 'background.paper',
          borderRadius: '8px 8px 0 0',
          borderBottom: '1px solid',
          borderColor: 'grey.200',
          boxShadow: '0px 2px 8px rgba(0,0,0,0.08)',
        }}
      >
        <Box sx={{ px: 2, minHeight: 64, display: 'flex', alignItems: 'center' }}>
          <Box
            sx={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              width: '100%',
            }}
          >
            <Typography variant="h6" sx={{ fontWeight: 600, color: 'text.primary' }}>
              {title}
              <Box
                component="span"
                sx={{
                  ml: 1,
                  px: 2,
                  py: 1,
                  borderRadius: 2,
                  bgcolor: 'primary.lighter',
                  color: 'primary.dark',
                  fontSize: '0.85rem',
                  fontWeight: 600,
                  border: '1px solid',
                  borderColor: 'primary.darker',
                }}
              >
                {rows.length} Payees
              </Box>
            </Typography>

            {onSearchChange && (
              <Box>
                <PayrollSearchBar
                  searchValue={searchValue}
                  onSearchChange={onSearchChange}
                  placeholder={searchPlaceholder}
                />
              </Box>
            )}
          </Box>
        </Box>

        {/* Tabs Section */}
        {tabs && (
          <Box
            ref={tabsRef}
            sx={{ borderTop: '1px solid', borderColor: 'grey.200', minHeight: 48 }}
          >
            {tabs}
          </Box>
        )}

        <TableSelectedAction
          numSelected={selectedCount}
          rowCount={targetRows.length}
          sx={{ minHeight: 64 }}
          onSelectAllRows={(checked) => {
            onSelectAllRows(
              checked,
              _.map(targetRows, (row) => String(row.line_item_id || row.id))
            );
          }}
          action={
            onDeleteSelected && (
              <Tooltip
                title={
                  isDeleteDisabled
                    ? 'Cannot delete when only one employee or loanout remains'
                    : 'Delete'
                }
              >
                <span>
                  <IconButton
                    color="primary"
                    onClick={onDeleteSelected}
                    disabled={isDeleteDisabled}
                  >
                    <Iconify icon="solar:trash-bin-trash-bold" />
                  </IconButton>
                </span>
              </Tooltip>
            )
          }
        />
      </Box>

      {/* Scrollable Table Content */}
      <Box
        sx={{
          flex: 1,
          overflow: 'hidden',
          height: `calc(100vh - ${layoutHeight}px)`,
          minHeight: 400,
        }}
      >
        <HorizontalScrollBar>
          <TableContainer
            sx={{
              maxHeight: `calc(100vh - ${layoutHeight}px)`,
              minHeight: `calc(100vh - ${layoutHeight}px)`,
              overflow: 'auto',
            }}
          >
            <Table sx={{ minWidth: minTableWidth }} stickyHeader>
              <TableHeadCustom
                headCells={headCells}
                onSort={onSort}
                orderBy={sortBy}
                order={sortDirection}
                onSelectAllRows={(checked) => {
                  onSelectAllRows(
                    checked,
                    _.map(targetRows, (row) => String(row.line_item_id || row.id))
                  );
                }}
                numSelected={selectedCount}
                rowCount={targetRows.length}
              />

              <TableBody>
                {isLoading ? (
                  <TableSkeleton />
                ) : (
                  _.map(paginatedRows, (row: T, index: number) => renderRow(row, index))
                )}

                {!isLoading && paginatedRows.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={headCells.length + 1}>
                      <EmptyContent title={emptyTitle} />
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </TableContainer>
        </HorizontalScrollBar>
      </Box>

      {/* Fixed Pagination */}
      {showPagination && (
        <Box
          ref={paginationRef}
          data-testid="payroll-table-pagination"
          className="payroll-table-pagination"
          sx={{
            position: 'sticky',
            bottom: 0,
            bgcolor: 'background.paper',
            borderTop: '1px solid',
            borderColor: 'grey.200',
            display: 'flex',
            justifyContent: 'flex-end',
            alignItems: 'center',
            borderRadius: '0 0 8px 8px',
            boxShadow: '0px -2px 8px rgba(0,0,0,0.08)',
            gap: 2,
            minHeight: 36,
          }}
        >
          <TablePaginationCustom
            count={pagination?.total || 0}
            page={pagination?.current_page ? pagination.current_page - 1 : 0}
            rowsPerPage={pagination?.limit || 5}
            onPageChange={handlePageChange}
            onRowsPerPageChange={handleRowsPerPageChange}
          />
          {showExpandAll && (
            <Button
              variant="outlined"
              size="small"
              onClick={handleExpandAll}
              sx={{
                textTransform: 'none',
                borderRadius: '999px',
                borderColor: 'success.main',
                bgcolor: 'success.lighter',
                color: 'success.main',
                px: 1.5,
                '&:hover': {
                  bgcolor: 'success.light',
                  borderColor: 'success.dark',
                },
              }}
            >
              {expandAll ? 'Collapse All' : 'Expand All'}
            </Button>
          )}
        </Box>
      )}
    </Box>
  );
};
