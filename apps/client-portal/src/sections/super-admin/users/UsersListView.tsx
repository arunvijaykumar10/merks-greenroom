import type { UserProfile, UserTableRow } from 'src/pages/users/types';

import _ from 'lodash';
import { useMemo, useState, useCallback } from 'react';

import { Stack, Button, Container, Typography } from '@mui/material';

import { useClientSort } from 'src/hooks';
import { useListUsersQuery } from 'src/pages/users/api';

import { Iconify } from 'src/components/iconify';

import UsersTable from './UsersTable';
import UserForm from './form/UserForm';

const UsersListView = () => {
  const [isOpen, setIsOpen] = useState<boolean>(false);
  const [selectedUser, setSelectedUser] = useState<UserTableRow | null>(null);
  const [searchValue, setSearchValue] = useState('');
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(25);

  const { data, isLoading } = useListUsersQuery({ search: searchValue });

  const users = useMemo(() => data?.users || [], [data]);
  const activeUsersCount = useMemo(() => _.sumBy(users, (user) => (user.active ? 1 : 0)), [users]);

  const tableData = useMemo(
    () =>
      _.map(users, (user) => ({
        ...user,
        full_name: user.full_name || `${user.first_name} ${user.last_name}`.trim(),
      })),
    [users]
  );

  const getSortValue = (user: UserProfile, key: string): string | number => {
    switch (key) {
      case 'full_name':
        return user.full_name || '';
      case 'email':
        return user.email || '';
      case 'phone_no':
        return user.phone_no || '';
      case 'active':
        return user.active ? 1 : 0;
      default:
        return '';
    }
  };

  const {
    sortedData: sortedUsers,
    sortConfig,
    handleSort,
  } = useClientSort({
    data: tableData,
    defaultSortKey: 'full_name',
    defaultDirection: 'asc',
    getSortValue,
  });

  const paginatedUsers = useMemo(() => {
    const startIndex = page * rowsPerPage;
    return sortedUsers.slice(startIndex, startIndex + rowsPerPage);
  }, [sortedUsers, page, rowsPerPage]);

  const tabCounts = useMemo(
    () => ({
      all: tableData.length,
      active: tableData.filter((user) => user.active).length,
      inactive: tableData.filter((user) => !user.active).length,
    }),
    [tableData]
  );

  const handleClose = useCallback(() => {
    setIsOpen(false);
    setSelectedUser(null);
  }, []);

  const handleEditUser = useCallback((user: UserTableRow) => {
    setSelectedUser(user);
    setIsOpen(true);
  }, []);

  const handleSearchChange = useCallback((value: string) => {
    setSearchValue(value);
    setPage(0);
  }, []);

  const handleStatusChange = useCallback(() => {
    // Frontend filtering only - no API call
  }, []);

  const handlePageChange = useCallback((newPage: number) => {
    setPage(newPage);
  }, []);

  const handleRowsPerPageChange = useCallback((newRowsPerPage: number) => {
    setRowsPerPage(newRowsPerPage);
    setPage(0);
  }, []);

  return (
    <Container maxWidth="xl" sx={{ mt: 4, mb: 4 }} data-testid="users-list-view">
      <Stack>
        <Stack sx={{ display: 'flex', flexDirection: 'row', justifyContent: 'space-between' }}>
          <Typography variant="h3" component="h1">
            Users List
          </Typography>
          <Button
            variant="contained"
            color="primary"
            sx={{ mb: 2 }}
            startIcon={<Iconify icon="solar:add-circle-bold" />}
            onClick={() => setIsOpen(true)}
          >
            Invite New User
          </Button>
        </Stack>
        <UsersTable
          users={paginatedUsers}
          onEditUser={handleEditUser}
          onSearchChange={handleSearchChange}
          onStatusChange={handleStatusChange}
          onSort={handleSort}
          onPageChange={handlePageChange}
          onRowsPerPageChange={handleRowsPerPageChange}
          searchValue={searchValue}
          statusValue="all"
          sortBy={sortConfig.key}
          sortDirection={sortConfig.direction}
          page={page}
          rowsPerPage={rowsPerPage}
          totalCount={sortedUsers.length}
          tabCounts={tabCounts}
          loading={isLoading}
        />
      </Stack>
      <UserForm
        isOpen={isOpen}
        onClose={handleClose}
        userData={selectedUser}
        activeUsersCount={activeUsersCount}
      />
    </Container>
  );
};

export default UsersListView;
