import type { UseFormReturn } from 'react-hook-form';
import type { ChangeEvent, SyntheticEvent } from 'react';
import type { UserProfile } from 'src/pages/users/types';
import type { CompanyAdmin } from 'src/pages/common/types';
import type { AdminRole } from 'src/pages/common/auth/types';

import _ from 'lodash';
import { useForm } from 'react-hook-form';
import { varAlpha } from 'minimal-shared/utils';
import { zodResolver } from '@hookform/resolvers/zod';
import { useMemo, useState, useEffect, useCallback } from 'react';

import { alpha } from '@mui/material/styles';
import {
  Box,
  Tab,
  Card,
  Tabs,
  Stack,
  Table,
  Avatar,
  Button,
  Dialog,
  Drawer,
  Switch,
  Popover,
  Tooltip,
  TableRow,
  TableBody,
  TableCell,
  TableHead,
  TextField,
  Container,
  IconButton,
  Typography,
  DialogTitle,
  DialogActions,
  DialogContent,
  InputAdornment,
  TableSortLabel,
} from '@mui/material';

import { cleanPhoneNumber } from 'src/utils/form';
import { getFormChanges } from 'src/utils/form/getFormChanges';
import { validatePhoneNumberInput } from 'src/utils/form-validations';

import { useSelector } from 'src/redux/store';
import { selectCurrentCompanyId } from 'src/redux/slice/selectors';
import { useAdminRolesQuery, useGetCompanyAdminsQuery } from 'src/pages/common/api';
import {
  useUpdateUserMutation,
  useActivateAdminMutation,
  useDeactivateAdminMutation,
  useUpdateAdminRoleMutation,
} from 'src/pages/users/api';

import { Label } from 'src/components/label';
import { toast } from 'src/components/snackbar';
import { Iconify } from 'src/components/iconify';
import { Scrollbar } from 'src/components/scrollbar';
import { PhoneField } from 'src/components/form-fields';
import { EmptyContent } from 'src/components/empty-content';
import { SplashScreen } from 'src/components/loading-screen';
import { TablePaginationCustom } from 'src/components/table';
import { Form, RHFTextField, RHFAutocomplete } from 'src/components/hook-form';

import { editAdminSchema } from 'src/sections/settings/general/validation';
import { InviteAdminForm } from 'src/sections/admin/dashboard/forms/invite-admin';

import { useAuthContext } from 'src/auth/hooks/use-auth-context';

interface SortConfig {
  value: string;
  direction: 'asc' | 'desc';
}

interface TableFilters {
  name: string;
  status: string;
  advancedFilters: Record<string, string>;
}

interface FilterRule {
  id: string;
  column: string;
  value: string;
}

const COLUMNS = [
  { value: 'full_name', label: 'Name', filterLabel: 'Name' },
  { value: 'email', label: 'Email', filterLabel: 'Email' },
  { value: 'phone_no', label: 'Phone Number', filterLabel: 'Phone Number' },
  { value: 'role_type', label: 'Job Title', filterLabel: 'Role' },
  { value: 'active', label: 'Status', filterLabel: 'Status' },
];

const STATUS_OPTIONS = [
  { label: 'All', value: 'all' },
  { label: 'Active', value: 'active' },
  { label: 'Inactive', value: 'inactive' },
];

const getInitials = (name: string) =>
  _.chain(name)
    .split(' ')
    .map((n) => _.head(n))
    .join('')
    .toUpper()
    .value();

const USER_FIELD_MAP: Record<string, (user: UserProfile) => string> = {
  full_name: (user) => user.full_name || '',
  email: (user) => user.email || '',
  phone_no: (user) => user.phone_no || '',
  role_type: (user) => user.role_type || '',
  active: (user) => (user.active ? 'Active' : 'Inactive'),
};

const getUserFieldValue = (user: UserProfile, field: string) => USER_FIELD_MAP[field]?.(user) || '';

const getSortValue = (user: UserProfile, value: string): string | number => {
  if (value === 'active') return user.active ? 1 : 0;
  return getUserFieldValue(user, value) || '';
};

const SortableHeader = ({
  column,
  sortConfig,
  onSort,
}: {
  column: { value: string; label: string };
  sortConfig: SortConfig;
  onSort: (value: string) => void;
}) => (
  <Box
    sx={{ cursor: 'pointer', display: 'flex', alignItems: 'center', height: '100%' }}
    onClick={() => onSort(column.value)}
  >
    <TableSortLabel
      active={sortConfig.value === column.value}
      direction={sortConfig.value === column.value ? sortConfig.direction : 'desc'}
      sx={{ fontWeight: 'bold', flexGrow: 1 }}
    >
      {column.label}
    </TableSortLabel>
  </Box>
);

const AvatarName = ({ fullName }: { fullName: string }) => (
  <Stack direction="row" alignItems="center" spacing={2}>
    <Avatar
      sx={{
        width: 40,
        height: 40,
        bgcolor: 'primary.main',
        color: 'primary.contrastText',
        fontSize: '0.875rem',
        fontWeight: 600,
      }}
    >
      {getInitials(fullName)}
    </Avatar>
    <Box>
      <Typography variant="subtitle2" fontWeight={600} sx={{ mb: 0.5 }}>
        {fullName}
      </Typography>
    </Box>
  </Stack>
);

const RoleSelector = ({
  methods,
  user,
  adminRoles,
  onUpdateRole,
  disabled,
}: {
  methods: UseFormReturn<Record<string, unknown>>;
  user: UserProfile;
  adminRoles: AdminRole[];
  onUpdateRole: (userId: number, roleId: number) => void;
  disabled: boolean;
}) => {
  const currentRole = useMemo(
    () => _.find(adminRoles, (role) => role.id === user.access_role_id) || null,
    [adminRoles, user.access_role_id]
  );

  return (
    <Form methods={methods}>
      <RHFAutocomplete
        name={`role_${user.id}`}
        options={adminRoles}
        getOptionLabel={(option) => option.name}
        value={currentRole}
        onChange={(event, newValue) => {
          if (newValue) onUpdateRole(user.id, newValue.id);
        }}
        size="small"
        disabled={disabled}
        sx={{ minWidth: 180 }}
      />
    </Form>
  );
};
interface EditAdminDialogProps {
  open: boolean;
  onClose: () => void;
  user: UserProfile | null;
  onSave: (
    userId: number,
    data: { first_name: string; last_name: string; phone_number: string }
  ) => void;
}

type FormValues = {
  first_name: string;
  last_name: string;
  phone_number: string;
};

const EditAdminDialog = ({ open, onClose, user, onSave }: EditAdminDialogProps) => {
  const methods = useForm<FormValues>({
    resolver: zodResolver(editAdminSchema),
    defaultValues: {
      first_name: '',
      last_name: '',
      phone_number: '',
    },
    mode: 'onChange',
  });

  const { handleSubmit, reset } = methods;

  useEffect(() => {
    if (user) {
      reset({
        first_name: user.first_name || '',
        last_name: user.last_name || '',
        phone_number: user.phone_no || '',
      });
    }
  }, [user, reset]);

  const onSubmit = (data: FormValues) => {
    if (!user) return;
    const cleanedPhone = cleanPhoneNumber(data.phone_number);
    onSave(user.id, { ...data, ...(cleanedPhone && { phone_number: cleanedPhone }) });
  };

  return (
    <Dialog open={open} onClose={onClose} maxWidth="sm" fullWidth>
      <DialogTitle>Edit Admin Details</DialogTitle>
      <Form methods={methods} onSubmit={handleSubmit(onSubmit)}>
        <DialogContent>
          <Stack spacing={3} sx={{ pt: 1 }}>
            <RHFTextField name="first_name" label="First Name" />
            <RHFTextField name="last_name" label="Last Name" />
            <PhoneField name="phone_number" label="Phone Number" />
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button onClick={onClose}>Cancel</Button>
          <Button type="submit" variant="contained">
            Save
          </Button>
        </DialogActions>
      </Form>
    </Dialog>
  );
};

const UsersTable = ({
  users,
  onPageChange,
  onRowsPerPageChange,
  page,
  rowsPerPage,
  totalCount,
  sortConfig,
  onSort,
  onDeactivateUser,
  onActivateUser,
  onUpdateRole,
  onEditUser,
  adminRoles,
  isUserLimitReached,
  methods,
}: {
  users: UserProfile[];
  onPageChange: (event: unknown, newPage: number) => void;
  onRowsPerPageChange: (event: ChangeEvent<HTMLInputElement>) => void;
  page: number;
  rowsPerPage: number;
  totalCount: number;
  sortConfig: SortConfig;
  onSort: (value: string) => void;
  onDeactivateUser: (id: number) => void;
  onActivateUser: (id: number) => void;
  onUpdateRole: (userId: number, roleId: number) => void;
  onEditUser: (user: UserProfile) => void;
  adminRoles: AdminRole[];
  isUserLimitReached: boolean;
  methods: UseFormReturn<Record<string, unknown>>;
}) => (
  <Box sx={{ position: 'relative' }}>
    <Scrollbar>
      <Table sx={{ minWidth: 960 }}>
        <TableHead>
          <TableRow sx={{ bgcolor: (theme) => alpha(theme.palette.grey[500], 0.04) }}>
            {_.map(COLUMNS, (column, index) => (
              <TableCell key={column.value} sx={{ minWidth: [200, 200, 150, 180, 120][index] }}>
                <SortableHeader column={column} sortConfig={sortConfig} onSort={onSort} />
              </TableCell>
            ))}
            <TableCell sx={{ minWidth: 80 }}>Actions</TableCell>
          </TableRow>
        </TableHead>
        <TableBody>
          {_.isEmpty(users) ? (
            <TableRow>
              <TableCell colSpan={6} sx={{ p: 0, border: 'none' }}>
                <EmptyContent filled title="No users found" sx={{ py: 10 }} />
              </TableCell>
            </TableRow>
          ) : (
            _.map(users, (user) => (
              <TableRow
                key={user.id}
                sx={{
                  '&:hover': {
                    bgcolor: (theme) => alpha(theme.palette.primary.main, 0.04),
                  },
                }}
              >
                <TableCell>
                  <Box
                    sx={{
                      maxWidth: 200,
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                      whiteSpace: 'nowrap',
                    }}
                  >
                    <AvatarName fullName={user.full_name} />
                  </Box>
                </TableCell>

                <TableCell>
                  <Typography variant="body2">{user.email}</Typography>
                </TableCell>

                <TableCell>
                  <Typography variant="body2">
                    {validatePhoneNumberInput(user.phone_no || '')}
                  </Typography>
                </TableCell>

                <TableCell>
                  <Tooltip title={`${user.role_type}`} arrow>
                    <Box>
                      <RoleSelector
                        methods={methods}
                        user={user}
                        adminRoles={adminRoles}
                        onUpdateRole={onUpdateRole}
                        disabled={!user.active}
                      />
                    </Box>
                  </Tooltip>
                </TableCell>

                <TableCell>
                  <Tooltip
                    title={
                      !user.active && isUserLimitReached
                        ? "You can't activate admin, already 10 admins reached"
                        : ''
                    }
                    arrow
                  >
                    <span>
                      <Switch
                        checked={user.active}
                        onChange={() =>
                          user.active ? onDeactivateUser(user.id) : onActivateUser(user.id)
                        }
                        color={user.active ? 'success' : 'error'}
                        disabled={!user.active && isUserLimitReached}
                        sx={{
                          '& .MuiSwitch-track': {
                            backgroundColor: user.active ? undefined : 'error.main',
                          },
                        }}
                      />
                    </span>
                  </Tooltip>
                </TableCell>

                <TableCell>
                  <IconButton onClick={() => onEditUser(user)} size="small" disabled={!user.active}>
                    <Iconify icon="solar:pen-bold" />
                  </IconButton>
                </TableCell>
              </TableRow>
            ))
          )}
        </TableBody>
      </Table>
    </Scrollbar>

    <TablePaginationCustom
      page={page - 1}
      count={totalCount}
      rowsPerPage={rowsPerPage}
      onPageChange={onPageChange}
      onRowsPerPageChange={onRowsPerPageChange}
      rowsPerPageOptions={[5, 10]}
    />
  </Box>
);

const useUserManagement = () => {
  const { user: authUser } = useAuthContext();
  const currentCompanyId = useSelector(selectCurrentCompanyId);
  const currentUserEmail = authUser?.user?.email;
  const {
    data: companyAdminsData,
    isLoading,
    refetch,
  } = useGetCompanyAdminsQuery(currentCompanyId, { skip: !currentCompanyId });
  const { data: adminRolesData } = useAdminRolesQuery();
  const [updateAdminRole] = useUpdateAdminRoleMutation();
  const [updateUser] = useUpdateUserMutation();
  const [activateAdmin] = useActivateAdminMutation();
  const [deactivateAdmin] = useDeactivateAdminMutation();
  const [defaultUsers, setDefaultUsers] = useState<UserProfile[]>([]);

  const adminRoles = useMemo(() => adminRolesData?.data?.admin_roles || [], [adminRolesData]);

  const getAdminField = (
    admin: CompanyAdmin,
    profileField: string,
    directField: string,
    fallback = ''
  ) => _.get(admin, `profile.${profileField}`, '') || _.get(admin, directField, '') || fallback;

  const users = useMemo(() => {
    if (!companyAdminsData?.admins) return [];
    return _.chain(companyAdminsData.admins)
      .reject((admin: CompanyAdmin) =>
        _.isEqual(getAdminField(admin, 'email', 'email'), currentUserEmail)
      )
      .map((admin: CompanyAdmin) => {
        const firstName = getAdminField(admin, 'first_name', 'first_name');
        const lastName = getAdminField(admin, 'last_name', 'last_name');
        return {
          id: admin.id,
          first_name: firstName,
          last_name: lastName,
          email: getAdminField(admin, 'email', 'email'),
          phone_no: getAdminField(admin, 'phone_number', 'phone_number'),
          legal_status: null,
          created_at: admin.created_at,
          updated_at: admin.updated_at,
          active: admin.active,
          full_name: _.trim(`${firstName} ${lastName}`),
          minor: null,
          super_admin: false,
          role_type: _.get(admin, 'access_role.name', '') || _.get(admin, 'role_type', '') || 'N/A',
          access_role_id: _.get(admin, 'access_role.id', 0) || admin.access_role_id || 0,
        };
      })
      .value();
  }, [companyAdminsData?.admins, currentUserEmail]);

  useEffect(() => {
    if (!_.isEmpty(users)) setDefaultUsers(users);
  }, [users]);

  return {
    users,
    adminRoles,
    isLoading,
    currentCompanyId,
    companyAdminsData,
    defaultUsers,
    setDefaultUsers,
    refetch,
    updateAdminRole,
    updateUser,
    activateAdmin,
    deactivateAdmin,
  };
};

const useTableState = () => {
  const [page, setPage] = useState(1);
  const [rowsPerPage, setRowsPerPage] = useState(5);
  const [sortConfig, setSortConfig] = useState<SortConfig>({
    value: 'full_name',
    direction: 'asc',
  });
  const [filters, setFilters] = useState<TableFilters>({
    name: '',
    status: 'all',
    advancedFilters: {},
  });
  const [anchorEl, setAnchorEl] = useState<HTMLButtonElement | null>(null);
  const [filterRules, setFilterRules] = useState<FilterRule[]>([]);

  return {
    page,
    setPage,
    rowsPerPage,
    setRowsPerPage,
    sortConfig,
    setSortConfig,
    filters,
    setFilters,
    anchorEl,
    setAnchorEl,
    filterRules,
    setFilterRules,
    filterOpen: _.isObject(anchorEl),
  };
};

const useDialogState = () => {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [lastAdminDialogOpen, setLastAdminDialogOpen] = useState(false);
  const [editDialogOpen, setEditDialogOpen] = useState(false);
  const [selectedUser, setSelectedUser] = useState<UserProfile | null>(null);

  return {
    drawerOpen,
    setDrawerOpen,
    lastAdminDialogOpen,
    setLastAdminDialogOpen,
    editDialogOpen,
    setEditDialogOpen,
    selectedUser,
    setSelectedUser,
  };
};

export function UserManagementTab() {
  const userManagement = useUserManagement();
  const tableState = useTableState();
  const dialogState = useDialogState();
  const methods = useForm({ defaultValues: {} });

  const executeAdminAction = async (action: () => Promise<unknown>, successMsg: string) => {
    try {
      await action();
      await userManagement.refetch();
      toast.success(successMsg);
    } catch {
      toast.error(successMsg);
    }
  };

  const handleDeactivate = async (id: number) => {
    executeAdminAction(
      () =>
        userManagement
          .deactivateAdmin({ companyId: userManagement.currentCompanyId, memberId: id })
          .unwrap(),
      'Member deactivated'
    );
  };

  const handleActivate = async (id: number) => {
    executeAdminAction(
      () =>
        userManagement
          .activateAdmin({ companyId: userManagement.currentCompanyId, memberId: id })
          .unwrap(),
      'Member activated'
    );
  };

  const updateUserRole = async (userId: number, roleId: number) => {
    await userManagement
      .updateAdminRole({
        companyId: userManagement.currentCompanyId,
        memberId: userId,
        roleId,
      })
      .unwrap();
    userManagement.setDefaultUsers((prev) =>
      _.map(prev, (u) => (u.id === userId ? { ...u, access_role_id: roleId } : u))
    );
  };

  const handleUpdateRole = async (userId: number, roleId: number) => {
    if (!userManagement.currentCompanyId || _.isEmpty(userManagement.defaultUsers)) return;
    const defaultUser = _.find(userManagement.defaultUsers, (u) => u.id === userId);
    if (!defaultUser) return;
    const changes = getFormChanges({
      defaultValues: { access_role_id: defaultUser.access_role_id },
      formValues: { access_role_id: roleId },
    });
    if (_.isEmpty(changes)) return;

    executeAdminAction(() => updateUserRole(userId, roleId), 'Role updated');
  };

  const closeEditDialog = () => {
    dialogState.setEditDialogOpen(false);
    dialogState.setSelectedUser(null);
  };

  const handleSaveUserDetails = async (
    userId: number,
    data: { first_name: string; last_name: string; phone_number: string }
  ) => {
    if (!userManagement.currentCompanyId) return;
    const admin = _.find(userManagement.companyAdminsData?.admins, (a) => a.id === userId);

    if (!admin?.profile?.id) {
      toast.error('Admin profile not found');
      return;
    }

    executeAdminAction(
      () =>
        userManagement
          .updateUser({
            id: admin.profile!.id,
            user_profile: {
              first_name: data.first_name,
              last_name: data.last_name,
              phone_no: data.phone_number,
            },
          })
          .unwrap()
          .then(() => closeEditDialog()),
      'Admin details updated'
    );
  };

  const resetToFirstPage = useCallback(() => tableState.setPage(1), [tableState]);

  const handleSort = useCallback(
    (value: string) => {
      tableState.setSortConfig((prev) => ({
        value,
        direction: prev.value === value && prev.direction === 'desc' ? 'asc' : 'desc',
      }));
    },
    [tableState]
  );

  const handleFilterStatus = useCallback(
    (event: SyntheticEvent, newValue: string) => {
      resetToFirstPage();
      tableState.setFilters((prev) => ({ ...prev, status: newValue }));
    },
    [tableState, resetToFirstPage]
  );

  const handleFilterName = useCallback(
    (event: ChangeEvent<HTMLInputElement>) => {
      resetToFirstPage();
      tableState.setFilters((prev) => ({ ...prev, name: event.target.value }));
    },
    [tableState, resetToFirstPage]
  );

  const getColumnOptions = (column: string) => {
    const values = _.compact(
      _.map(userManagement.users, (user) => getUserFieldValue(user, column))
    );
    return _.sortBy(_.uniq(values));
  };

  const updateFilterRule = (updates: Partial<FilterRule>) => {
    const currentRule = tableState.filterRules[0] || { id: '1', column: '', value: '' };
    const updatedRule = { ...currentRule, ...updates };
    tableState.setFilterRules([updatedRule]);

    const advancedFilters =
      updatedRule.column && updatedRule.value ? { [updatedRule.column]: updatedRule.value } : {};

    tableState.setFilters((prev) => ({ ...prev, advancedFilters }));
    resetToFirstPage();
  };

  const clearAdvancedFilters = () => {
    tableState.setFilterRules([]);
    tableState.setFilters((prev) => ({ ...prev, advancedFilters: {} }));
    resetToFirstPage();
  };

  const dataFiltered = useMemo(() => {
    const { value, direction } = tableState.sortConfig;
    let filtered = _.clone(userManagement.users);

    if (tableState.filters.name) {
      filtered = _.filter(filtered, (user) =>
        _.some([user.full_name, user.email, user.phone_no], (field) =>
          _.includes(_.toLower(field || ''), _.toLower(tableState.filters.name))
        )
      );
    }

    if (tableState.filters.status !== 'all') {
      filtered = _.filter(filtered, (user) =>
        tableState.filters.status === 'active' ? user.active : !user.active
      );
    }

    for (const [column, filterValue] of _.toPairs(tableState.filters.advancedFilters)) {
      filtered = _.filter(filtered, (user) => getUserFieldValue(user, column) === filterValue);
    }

    return _.orderBy(filtered, [(user) => getSortValue(user, value)], [direction]);
  }, [userManagement.users, tableState.sortConfig, tableState.filters]);

  const tabCounts = useMemo(
    () => ({
      all: _.size(userManagement.users),
      active: _.size(_.filter(userManagement.users, 'active')),
      inactive: _.size(_.filter(userManagement.users, (user) => !user.active)),
    }),
    [userManagement.users]
  );

  const isUserLimitReached = tabCounts.active >= 10;
  const paginatedData = _.slice(
    dataFiltered,
    (tableState.page - 1) * tableState.rowsPerPage,
    tableState.page * tableState.rowsPerPage
  );

  const filterColumnOptions = useMemo(
    () => _.map(COLUMNS, (col) => ({ value: col.value, label: col.filterLabel })),
    []
  );

  return (
    <Container maxWidth="xl" sx={{ py: 4 }}>
      <Stack direction="row" alignItems="center" justifyContent="space-between" sx={{ mb: 4 }}>
        <Stack direction="row" alignItems="center" spacing={2}>
          <Avatar
            sx={{ bgcolor: 'primary.main', width: 48, height: 48, color: 'primary.contrastText' }}
          >
            <Iconify icon="solar:users-group-rounded-bold" width={24} />
          </Avatar>
          <Typography variant="h3" component="h1">
            User Management
          </Typography>
        </Stack>
        <Button
          variant="contained"
          size="large"
          startIcon={<Iconify icon="solar:add-circle-bold" />}
          onClick={() => dialogState.setDrawerOpen(true)}
          disabled={isUserLimitReached}
        >
          Invite User
        </Button>
      </Stack>

      <Card elevation={0} sx={{ border: 1, borderColor: 'divider' }}>
        <Tabs
          value={tableState.filters.status}
          onChange={handleFilterStatus}
          sx={[
            (theme) => ({
              px: 2.5,
              boxShadow: `inset 0 -2px 0 0 ${varAlpha(theme.vars.palette.grey['500Channel'], 0.08)}`,
            }),
          ]}
        >
          {_.map(STATUS_OPTIONS, (tab) => {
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
                      ((tabValue === 'all' || tabValue === tableState.filters.status) &&
                        'filled') ||
                      'soft'
                    }
                    color={
                      (tabValue === 'active' && 'success') ||
                      (tabValue === 'inactive' && 'error') ||
                      'default'
                    }
                  >
                    {tabCounts[tabValue as keyof typeof tabCounts] || 0}
                  </Label>
                }
              />
            );
          })}
        </Tabs>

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
            <TextField
              sx={{ width: 400 }}
              value={tableState.filters.name}
              onChange={handleFilterName}
              placeholder="Search by name, email, or phone..."
              slotProps={{
                input: {
                  startAdornment: (
                    <InputAdornment position="start">
                      <Iconify icon="eva:search-fill" sx={{ color: 'text.disabled' }} />
                    </InputAdornment>
                  ),
                },
              }}
            />
            <Button
              variant={_.size(tableState.filters.advancedFilters) > 0 ? 'contained' : 'outlined'}
              color="primary"
              onClick={(e) => tableState.setAnchorEl(e.currentTarget)}
              startIcon={<Iconify icon="solar:filter-bold" />}
            >
              Filter
            </Button>
          </Box>
        </Box>

        {_.size(tableState.filters.advancedFilters) > 0 && (
          <Box sx={{ px: 2.5, pb: 1 }}>
            <Stack direction="row" spacing={1} alignItems="center" flexWrap="wrap">
              <Typography variant="body2" color="text.secondary">
                Filtered :
              </Typography>
              {_.map(tableState.filters.advancedFilters, (value, column) => {
                const columnLabel =
                  _.find(COLUMNS, (col) => col.value === column)?.filterLabel || column;
                return (
                  <Label
                    key={column}
                    variant="soft"
                    color="primary"
                    endIcon={
                      <Iconify
                        icon="mingcute:close-line"
                        sx={{ cursor: 'pointer' }}
                        onClick={() => {
                          const newFilters = _.omit(tableState.filters.advancedFilters, column);
                          tableState.setFilters((prev) => ({
                            ...prev,
                            advancedFilters: newFilters,
                          }));
                          tableState.setFilterRules([]);
                        }}
                      />
                    }
                  >
                    {columnLabel}: {value}
                  </Label>
                );
              })}
            </Stack>
          </Box>
        )}

        {userManagement.isLoading ? (
          <Box sx={{ p: 10, textAlign: 'center' }}>
            <SplashScreen />
          </Box>
        ) : (
          <UsersTable
            users={paginatedData}
            onPageChange={(e, newPage) => tableState.setPage(newPage + 1)}
            onRowsPerPageChange={(e) => {
              tableState.setRowsPerPage(_.toNumber(e.target.value));
              tableState.setPage(1);
            }}
            page={tableState.page}
            rowsPerPage={tableState.rowsPerPage}
            totalCount={dataFiltered.length}
            sortConfig={tableState.sortConfig}
            onSort={handleSort}
            onDeactivateUser={handleDeactivate}
            onActivateUser={handleActivate}
            onUpdateRole={handleUpdateRole}
            onEditUser={(user) => {
              dialogState.setSelectedUser(user);
              dialogState.setEditDialogOpen(true);
            }}
            adminRoles={userManagement.adminRoles || []}
            isUserLimitReached={isUserLimitReached}
            methods={methods}
          />
        )}
      </Card>

      <Drawer
        anchor="right"
        open={dialogState.drawerOpen}
        onClose={() => dialogState.setDrawerOpen(false)}
        slotProps={{
          paper: {
            sx: { width: 400, p: 3 },
          },
        }}
      >
        <Stack spacing={3}>
          <Stack direction="row" alignItems="center" justifyContent="space-between">
            <Typography variant="h6">Invite User</Typography>
            <IconButton onClick={() => dialogState.setDrawerOpen(false)}>
              <Iconify icon="mingcute:close-line" />
            </IconButton>
          </Stack>

          <InviteAdminForm
            onClose={() => {
              dialogState.setDrawerOpen(false);
              userManagement.refetch();
            }}
            isViewMode={false}
          />
        </Stack>
      </Drawer>

      <Popover
        open={tableState.filterOpen}
        anchorEl={tableState.anchorEl}
        onClose={() => tableState.setAnchorEl(null)}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
        transformOrigin={{ vertical: 'top', horizontal: 'right' }}
      >
        <Stack sx={{ p: 2, width: 400 }}>
          <Stack direction="row" spacing={1} alignItems="center" sx={{ mb: 2 }}>
            <IconButton size="small" onClick={() => tableState.setAnchorEl(null)}>
              <Iconify icon="mingcute:close-line" />
            </IconButton>
            <Typography variant="subtitle2">Filters</Typography>
          </Stack>

          <Stack spacing={2}>
            <Form methods={methods}>
              <Stack direction="row" spacing={1} alignItems="center">
                <RHFAutocomplete
                  name="filterColumn"
                  options={filterColumnOptions}
                  getOptionLabel={(option) => option.label}
                  value={
                    _.find(
                      filterColumnOptions,
                      (col) => col.value === tableState.filterRules[0]?.column
                    ) || null
                  }
                  onChange={(event, newValue) => {
                    updateFilterRule({ column: newValue?.value || '', value: '' });
                  }}
                  label="Column"
                  size="small"
                  sx={{ flex: 4 }}
                />
                <RHFAutocomplete
                  name="filterValue"
                  disabled={!tableState.filterRules[0]?.column}
                  options={getColumnOptions(tableState.filterRules[0]?.column || '')}
                  value={tableState.filterRules[0]?.value || ''}
                  onChange={(event, value) => {
                    updateFilterRule({ value: value || '' });
                    tableState.setAnchorEl(null);
                  }}
                  label="Value"
                  size="small"
                  sx={{ flex: 4 }}
                />
              </Stack>
            </Form>

            {_.size(tableState.filters.advancedFilters) > 0 && (
              <Button
                size="small"
                color="error"
                onClick={() => {
                  clearAdvancedFilters();
                  tableState.setAnchorEl(null);
                }}
              >
                Clear Filters
              </Button>
            )}
          </Stack>
        </Stack>
      </Popover>

      <EditAdminDialog
        open={dialogState.editDialogOpen}
        onClose={closeEditDialog}
        user={dialogState.selectedUser}
        onSave={handleSaveUserDetails}
      />
    </Container>
  );
}
