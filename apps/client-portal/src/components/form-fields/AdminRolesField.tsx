import _ from 'lodash';
import React from 'react';

import { useAdminRolesQuery } from 'src/pages/common/api';

import { CustomRHFAutoComplete } from './CustomRHFAutoComplete';

import type { RHFAutocompleteProps } from '../hook-form';

type AdminRolesFieldProps = Omit<RHFAutocompleteProps, 'options'>;

export const AdminRolesField = ({ name, label, ...other }: AdminRolesFieldProps) => {
  const { data: rolesresponse } = useAdminRolesQuery();
  const roles = rolesresponse?.data?.admin_roles ?? [];
  const transformedRoles = _.sortBy(
    _.map(roles, (role) => ({
      id: role?.id,
      label: role?.name,
      value: role?.id,
    })),
    'label'
  );
  return <CustomRHFAutoComplete options={transformedRoles} name={name} label={label} {...other} />;
};
