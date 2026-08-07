import type { SerializedError } from '@reduxjs/toolkit';
import type { UserTableRow } from 'src/pages/users/types';
import type { FetchBaseQueryError } from '@reduxjs/toolkit/query';

import _ from 'lodash';
import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';

import { Box, Stack, Button, Drawer, IconButton, Typography } from '@mui/material';

import { getFormChanges } from 'src/utils/form/getFormChanges';
import { cleanPhoneNumber } from 'src/utils/form/cleanPhoneNo';

import { useInviteUserMutation, useUpdateUserMutation } from 'src/pages/users/api';

import { toast } from 'src/components/snackbar';
import { Iconify } from 'src/components/iconify';

import { UserFormBase } from 'src/sections/common/UserFormBase';

import UserFormContent from './UserFormContent';
import userCreationSchema from './userCreationSchema';

import type { UserCreationSchemaType } from './userCreationSchema';

interface AddUserFormProps {
  isOpen: boolean;
  onClose: () => void;
  userData?: UserTableRow | null;
  activeUsersCount: number;
}

const getDefaultValues = (userData?: UserTableRow | null): UserCreationSchemaType => ({
  first_name: _.get(userData, 'first_name', ''),
  last_name: _.get(userData, 'last_name', ''),
  email: _.get(userData, 'email', ''),
  phone: _.get(userData, 'phone_no', '') || '',
  is_active: !!_.get(userData, 'active', false),
});

const UserForm = ({ isOpen, onClose, userData, activeUsersCount }: AddUserFormProps) => {
  const [inviteUser] = useInviteUserMutation();
  const [updateUser] = useUpdateUserMutation();
  const isEdit = !!userData;

  const defaultValues = getDefaultValues(userData);

  const formMethods = useForm<UserCreationSchemaType>({
    resolver: zodResolver(userCreationSchema),
    defaultValues,
    mode: 'onChange',
  });
  const { reset } = formMethods;

  const buildUpdatePayload = (changes: Partial<UserCreationSchemaType>) => ({
    ..._.pick(changes, ['first_name', 'last_name', 'email']),
    ...(_.has(changes, 'is_active') && { active: !!changes.is_active }),
    ...(_.has(changes, 'phone') && changes.phone && { phone_no: cleanPhoneNumber(changes.phone) }),
  });

  const getErrorMessage = (error: FetchBaseQueryError | SerializedError, mode: string) => {
    if ('data' in error && error.data && typeof error.data === 'object' && 'error' in error.data) {
      return (error.data as { error: string }).error;
    }
    return `Failed to ${mode} user`;
  };

  const onSubmit = async (data: UserCreationSchemaType) => {
    // Prevent deactivating the last active user
    if (isEdit && userData?.active && !data.is_active && activeUsersCount === 1) {
      toast.error('Cannot deactivate the last active user');
      return;
    }

    const userProfile = {
      first_name: data.first_name,
      last_name: data.last_name,
      email: data.email,
      active: !!data.is_active,
      ...(data.phone && { phone_no: data.phone }),
    };

    try {
      if (isEdit && userData) {
        const changes = getFormChanges({ defaultValues, formValues: data });
        if (!_.isEmpty(changes)) {
          const payload = buildUpdatePayload(changes);
          await updateUser({ id: userData.id, user_profile: payload }).unwrap();
        }
      } else {
        await inviteUser({ invitation: { ...userProfile, super_admin: true } }).unwrap();
      }
      onClose();
      reset();
    } catch (error) {
      const mode = isEdit ? 'update' : 'create';
      console.error(`Failed to ${mode} user`, error);
      const err = error as FetchBaseQueryError | SerializedError;
      toast.error(getErrorMessage(err, mode));
    }
  };

  useEffect(() => reset(getDefaultValues(userData)), [userData, reset]);

  return (
    <Drawer anchor="right" open={isOpen} onClose={onClose}>
      <Box
        sx={{
          minHeight: '100%',
          width: { xs: '100vw', sm: 480 },
          display: 'flex',
          flexDirection: 'column',
          bgcolor: 'background.paper',
        }}
      >
        <Stack spacing={3} sx={{ p: 3 }}>
          <Stack direction="row" alignItems="center" justifyContent="space-between">
            <Typography variant="h5" fontWeight={600}>
              {isEdit ? 'Edit User' : 'Add New User'}
            </Typography>
            <IconButton
              onClick={onClose}
              sx={{
                '&:hover': {
                  color: 'error.main',
                },
              }}
            >
              <Iconify icon="solar:close-circle-bold" width={24} height={24} />
            </IconButton>
          </Stack>

          <UserFormBase
            formMethods={formMethods}
            onSubmit={onSubmit}
            submitButtonText={isEdit ? 'Update User' : 'Invite User'}
            showSubmitButton={false}
            formId="user-form"
            emailDisabled={!!userData}
          >
            <UserFormContent userData={userData} activeUsersCount={activeUsersCount} />
          </UserFormBase>

          <Button type="submit" form="user-form" variant="contained" fullWidth size="large">
            {isEdit ? 'Update User' : 'Invite User'}
          </Button>
        </Stack>
      </Box>
    </Drawer>
  );
};

export default UserForm;
