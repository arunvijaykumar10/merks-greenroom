import type { WorkLocation } from 'src/pages/common/types';

import { useMemo } from 'react';
import { Controller, useFormContext } from 'react-hook-form';

import { Skeleton } from '@mui/material';

import { useWorkLocationsQuery } from 'src/pages/common/api';

import { CustomRHFAutoComplete } from 'src/components/form-fields';

import type { RHFAutocompleteProps } from '../hook-form';

type WorkLocationFieldProps = Omit<RHFAutocompleteProps, 'options'>;

export const WorkLocationField = ({ name, ...other }: WorkLocationFieldProps) => {
  const { control } = useFormContext();
  const { data: workLocationsResponse, isLoading: loading } = useWorkLocationsQuery();
  const workLocations = useMemo(() => {
    if (Array.isArray(workLocationsResponse)) {
      return workLocationsResponse;
    }
    return workLocationsResponse?.data || [];
  }, [workLocationsResponse]);

  const workLocationOptions = workLocations.map((location: WorkLocation) => ({
    id: location.id,
    label: `${location.full_address}`,
    value: location.id,
  }));

  if (loading) return <Skeleton variant="text" height={50} />;

  return (
    <Controller
      name={name}
      control={control}
      render={() => (
        <CustomRHFAutoComplete
          name={name}
          options={workLocationOptions}
          loading={loading}
          fullWidth
          getOptionLabel={(option) => option?.label || ''}
          isOptionEqualToValue={(option, value) => option.full_address === value?.full_address}
          {...other}
        />
      )}
    />
  );
};
