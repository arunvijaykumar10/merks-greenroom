import type { TableHeadCellProps } from 'src/components/table';
import type { UserProfile, UserTableRow } from 'src/pages/users/types';

import _ from 'lodash';
import { varAlpha } from 'minimal-shared/utils';
import { useMemo, useState, useCallback } from 'react';

import {
  Box,
  Tab,
  Card,
  Tabs,
  Table,
  TableRow,
  TableBody,
  TableCell,
  TableHead,
  TextField,
  IconButton,
  InputAdornment,
  TableSortLabel,
} from '@mui/material';

import { Label } from 'src/components/label';
import { Iconify } from 'src/components/iconify';
import { Scrollbar } from 'src/components/scrollbar';
import { TableNoData, TablePaginationCustom } from 'src/components/table';

const TABLE_HEAD: TableHeadCellProps[] = [
  { id: 'full_name', label: 'Name' },
  { id: 'email', label: 'Email' },
  { id: 'phone_no', label: 'Phone' },
  { id: 'active', label: 'Status' },
];

const STATUS_OPTIONS = [
  {
    label: 'All',
    value: 'all',
  },
  {
    label: 'Active',
    value: 'active',
  },
  {
    label: 'Inactive',
    value: 'inactive',
  },
];

interface UsersTableProps {
  users: UserProfile[];
  onEditUser: (user: UserTableRow) => void;
  onSearchChange: (value: string) => void;
  onStatusChange: (status: string) => void;
  onSort: (sortBy: string) => void;
  onPageChange: (page: number) => void;
  onRowsPerPageChange: (rowsPerPage: number) => void;
  searchValue: string;
  statusValue: string;
  sortBy: string;
  sortDirection: 'asc' | 'desc';
  page: number;
  rowsPerPage: number;
  totalCount: number;
  tabCounts: {
    all: number;
    active: number;
    inactive: number;
  };
  loading: boolean;
}

const UsersTable = ({
  users,
  onEditUser,
  onSearchChange,
  onStatusChange,
  onSort,
  onPageChange,
  onRowsPerPageChange,
  searchValue,
  statusValue,
  sortBy,
  sortDirection,
  page,
  rowsPerPage,
  totalCount,
  tabCounts,
  loading,
}: UsersTableProps) => {
  const [currentStatus, setCurrentStatus] = useState('all');

  const tableData = _.map(users, (user) =>
    _.pick(user, ['id', 'full_name', 'email', 'phone_no', 'active', 'first_name', 'last_name'])
  );

  const filteredData = useMemo(() => {
    if (currentStatus === 'all') return tableData;
    return tableData.filter((user) => (currentStatus === 'active' ? user.active : !user.active));
  }, [tableData, currentStatus]);

  const handleFilterStatus = useCallback((_event: React.SyntheticEvent, newValue: string) => {
    setCurrentStatus(newValue);
  }, []);

  const handleSearchChange = useCallback(
    (event: React.ChangeEvent<HTMLInputElement>) => {
      onSearchChange(event.target.value);
    },
    [onSearchChange]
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

  const notFound = !filteredData.length && !loading;
  return (
    <Card sx={{ m: 3 }}>
      <Tabs
        value={currentStatus}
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
          const count = tabCounts[tabValue as keyof typeof tabCounts] || 0;

          return (
            <Tab
              key={tabValue}
              iconPosition="end"
              value={tabValue}
              label={tab.label}
              icon={
                <Label
                  variant={
                    ((tabValue === 'all' || tabValue === currentStatus) && 'filled') || 'soft'
                  }
                  color={
                    (tabValue === 'active' && 'success') ||
                    (tabValue === 'inactive' && 'error') ||
                    'default'
                  }
                >
                  {count}
                </Label>
              }
            />
          );
        })}
      </Tabs>

      <Box sx={{ p: 2.5 }}>
        <TextField
          value={searchValue}
          onChange={handleSearchChange}
          placeholder="Search users..."
          sx={{ width: 300 }}
          slotProps={{
            input: {
              startAdornment: (
                <InputAdornment position="start">
                  <Iconify icon="eva:search-fill" sx={{ color: 'text.disabled' }} />
                </InputAdornment>
              ),
              endAdornment: searchValue && (
                <InputAdornment position="end">
                  <IconButton
                    size="small"
                    onClick={() => onSearchChange('')}
                    sx={{ color: 'text.disabled' }}
                  >
                    <Iconify icon="mingcute:close-line" />
                  </IconButton>
                </InputAdornment>
              ),
            },
          }}
        />
      </Box>

      <Box sx={{ position: 'relative' }}>
        <Scrollbar>
          <Table sx={{ minWidth: 960 }}>
            <TableHead>
              <TableRow>
                {TABLE_HEAD.map((headCell) => (
                  <TableCell key={headCell.id}>
                    <TableSortLabel
                      active={sortBy === headCell.id}
                      direction={sortBy === headCell.id ? sortDirection : 'asc'}
                      onClick={() => onSort(headCell.id)}
                    >
                      {headCell.label}
                    </TableSortLabel>
                  </TableCell>
                ))}
                <TableCell>Edit</TableCell>
              </TableRow>
            </TableHead>

            <TableBody>
              {filteredData.map((row) => (
                <TableRow key={row.id}>
                  <TableCell>{row.full_name}</TableCell>
                  <TableCell>{row.email}</TableCell>
                  <TableCell>{row.phone_no}</TableCell>
                  <TableCell>
                    <Label color={row.active ? 'success' : 'error'}>
                      {row.active ? 'Active' : 'Inactive'}
                    </Label>
                  </TableCell>
                  <TableCell>
                    <IconButton onClick={() => onEditUser(row)}>
                      <Iconify icon="solar:pen-bold" width={20} height={20} />
                    </IconButton>
                  </TableCell>
                </TableRow>
              ))}
              <TableNoData notFound={notFound} />
            </TableBody>
          </Table>
        </Scrollbar>
      </Box>
      <TablePaginationCustom
        page={page}
        count={totalCount}
        rowsPerPage={rowsPerPage}
        onPageChange={handlePageChange}
        onRowsPerPageChange={handleRowsPerPageChange}
      />
    </Card>
  );
};

export default UsersTable;
