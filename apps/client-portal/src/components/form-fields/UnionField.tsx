import _ from 'lodash';
import React, { useMemo } from 'react';
import { useFormContext } from 'react-hook-form';

import { useSelector } from 'src/redux/store';
import { useListUnionsQuery } from 'src/pages/common/api';
import { selectCurrentCompanyId } from 'src/redux/slice/selectors';
import { useGetUnionConfigQuery } from 'src/pages/common/companies/api';

import { CustomRHFAutoComplete } from './CustomRHFAutoComplete';

import type { RHFAutocompleteProps } from '../hook-form';

export interface UnionFieldProps extends Omit<RHFAutocompleteProps, 'options'> {
  departmentNameField?: string;
  extraActions?: () => void;
}

export const UnionField = ({
  name,
  label,
  disabled,
  departmentNameField,
  extraActions,
  ...rest
}: UnionFieldProps) => {
  const { setValue } = useFormContext();
  const currentCompanyId = useSelector(selectCurrentCompanyId);
  const { data: unionConfigResponse } = useGetUnionConfigQuery(currentCompanyId || 0, {
    skip: !currentCompanyId,
  });
  const { data: unionsResponse } = useListUnionsQuery();
  const unionsOpts = useMemo(() => {
    const companyUnions = _.filter(
      unionsResponse?.unions || [],
      (union) =>
        typeof union === 'object' &&
        union !== null &&
        'id' in union &&
        'name' in union &&
        _.some(
          unionConfigResponse?.data?.company_union_configurations || [],
          (config) => config.union_name === union.name
        )
    );
    return _.map(companyUnions, (union) => ({
      id: union.id,
      label: union.name,
      value: union.id,
    }));
  }, [unionConfigResponse?.data?.company_union_configurations, unionsResponse?.unions]);

  return (
    <CustomRHFAutoComplete
      name={name}
      label={label}
      options={unionsOpts}
      disabled={disabled}
      onChange={(_event, newValue) => {
        setValue(name, newValue, { shouldValidate: true, shouldDirty: true });
        extraActions?.();
      }}
      {...rest}
    />
  );
};
