import _ from 'lodash';
import { useMemo } from 'react';
import { useFormContext } from 'react-hook-form';

import { Skeleton } from '@mui/material';

import { useSelector } from 'src/redux/store';
import { useEmployeeRolesQuery } from 'src/pages/common/api';
import { selectCurrentCompanyId } from 'src/redux/slice/selectors';

import { useAuthContext } from 'src/auth/hooks';

import { RHFTypeaheadField } from './TypeAheadField';
import { CustomRHFAutoComplete } from './CustomRHFAutoComplete';

type JobTitlesFieldsProps = {
  unionStatusField: string;
  unionField: string;
  name: string;
  label: string;
};

const JobTitlesField = ({ name, label, unionStatusField, unionField }: JobTitlesFieldsProps) => {
  const { watch } = useFormContext();
  const { currentCompany } = useAuthContext();
  const unionStatus = watch(unionStatusField);
  const unionValue = watch(unionField);
  const currentCompanyId = useSelector(selectCurrentCompanyId);

  const unionId = useMemo(() => {
    if (_.isNumber(unionValue)) {
      return unionValue;
    }

    return unionValue?.id || 0;
  }, [unionValue]);

  const companyUnionConfigId = useMemo(
    () =>
      _.find(currentCompany?.union_configs || [], {
        union_association_id: unionId,
      })?.id,
    [currentCompany?.union_configs, unionId]
  );

  const { data: jobTitlesResponse, isFetching: isJobTitlesFetching } = useEmployeeRolesQuery(
    {
      companyId: currentCompanyId,
      companyUnionConfigId,
    },
    {
      skip: !currentCompanyId || !companyUnionConfigId,
    }
  );

  const showUnionField = useMemo(() => {
    const value = typeof unionStatus === 'object' ? unionStatus?.value : unionStatus;
    return value === 'union';
  }, [unionStatus]);

  const isUnionCompany = useMemo(
    () =>
      _.some(currentCompany?.union_configs || [], {
        union_type: 'union',
      }),
    [currentCompany?.union_configs]
  );

  const jobTitles = useMemo(
    () => jobTitlesResponse?.data?.union_roles || [],
    [jobTitlesResponse?.data]
  );

  const jobTitlesOpts = useMemo(() => {
    if (showUnionField && isUnionCompany) {
      return _.map(jobTitles, (role) => ({
        id: role.id,
        label: role.name,
        value: role.id,
      }));
    }

    return _.map(jobTitlesResponse?.data?.non_union_roles, (role) => ({
      id: role.id,
      label: role.name,
      value: role.id,
    }));
  }, [jobTitlesResponse?.data, showUnionField, isUnionCompany, jobTitles]);

  if (isJobTitlesFetching) {
    return <Skeleton variant="rectangular" height={56} />;
  }

  return showUnionField ? (
    <CustomRHFAutoComplete name={name} label={label} options={jobTitlesOpts} />
  ) : (
    <RHFTypeaheadField name={name} label={label} options={jobTitlesOpts} />
  );
};

export default JobTitlesField;
