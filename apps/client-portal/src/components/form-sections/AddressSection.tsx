import type { RadarAutocompleteAddress } from 'src/pages/common/types';

import _ from 'lodash';
import { useMemo, useState } from 'react';
import { useController, useFormContext } from 'react-hook-form';

import { Box, Stack, Skeleton, TextField, Autocomplete } from '@mui/material';

import { useLabelShrink } from 'src/hooks/useLabelShrink';

import { RadarService } from 'src/services/radarService';

import { CityField, StateField, AddressField, ZipCodeField } from 'src/components/form-fields';

import { RHFAutocomplete } from '../hook-form';
import { LabelWithIcon } from '../LabelWithIcon';

interface AddressSectionProps {
  prefix: string;
  isRequired?: boolean;
  isStateDropDown?: boolean;
  size?: 'small' | 'medium';
}

const STATES = ['NY', 'CT', 'PA', 'NJ'];

const getSkeletonHeight = (size: 'small' | 'medium') => (size === 'small' ? 40 : 56);

const renderStateField = (
  isStateDropDown: boolean,
  prefix: string,
  isRequired: boolean,
  size: 'small' | 'medium'
) => {
  const stateLabel = `State ${isRequired ? '*' : ''}`;
  return isStateDropDown ? (
    <RHFAutocomplete options={STATES} name={`${prefix}.state`} label={stateLabel} size={size} />
  ) : (
    <StateField
      name={`${prefix}.state`}
      label={stateLabel}
      size={size}
      autoComplete="address-level1"
    />
  );
};

export const AddressSection = ({
  prefix,
  isRequired = false,
  isStateDropDown = false,
  size = 'medium',
}: AddressSectionProps) => {
  const [addressOptions, setAddressOptions] = useState<RadarAutocompleteAddress[]>([]);
  const [addressLoading, setAddressLoading] = useState(false);
  const { setValue, control } = useFormContext();
  const { field: addressField } = useController({ name: `${prefix}.address_1`, control });
  const { shrink, labelRef } = useLabelShrink();

  const debouncedAddressSearch = useMemo(
    () =>
      _.debounce(async (query: string) => {
        const queryLength = _.get(query, 'length', 0);
        if (!query || queryLength < 3) {
          setAddressOptions([]);
          return;
        }

        setAddressLoading(true);
        try {
          const addresses = await RadarService.autocomplete(query);
          setAddressOptions(addresses);
        } catch (error) {
          console.error('Address autocomplete failed:', error);
          setAddressOptions([]);
        } finally {
          setAddressLoading(false);
        }
      }),
    []
  );

  const handleAddressSelect = async (address: RadarAutocompleteAddress | null) => {
    if (!address) return;

    const addresses = await RadarService.geocode(address.matched_address);

    if (addresses.length > 0) {
      const radarAddress = addresses[0];
      setValue(`${prefix}.address_1`, _.get(radarAddress, 'address_line_1', ''));
      setValue(`${prefix}.address_2`, _.get(radarAddress, 'address_line_2', ''));
      setValue(`${prefix}.city`, _.get(radarAddress, 'city', ''));
      setValue(`${prefix}.state`, _.get(radarAddress, 'state', ''));
      setValue(`${prefix}.zip_code`, _.get(radarAddress, 'zip_code', ''));
    } else {
      setValue(`${prefix}.address_1`, address.matched_address);
    }
  };

  return (
    <Stack spacing={3}>
      <Stack direction="row" spacing={2} flexWrap="wrap">
        <Box flex={1} minWidth={250}>
          <Autocomplete
            options={addressOptions}
            loading={addressLoading}
            getOptionLabel={(option) => {
              if (_.isString(option)) return option;
              return _.get(option, 'matched_address', '');
            }}
            onInputChange={(event, value) => {
              addressField.onChange(value);
              debouncedAddressSearch(value);
            }}
            onChange={(event, value) => {
              if (_.isString(value)) {
                setValue(`${prefix}.address_1`, value);
              } else {
                handleAddressSelect(value);
              }
            }}
            inputValue={_.get(addressField, 'value', '')}
            freeSolo
            filterOptions={(x) => x}
            renderInput={(params) => (
              <TextField
                {...params}
                label={
                  <LabelWithIcon
                    label={`Address 1 ${isRequired ? '*' : ''}`}
                    showIcon={shrink}
                    title="Address 1 must contain at least one alphabet and can only contain letters, numbers, spaces, and ()-,/#.'& characters (max 60 characters)"
                  />
                }
                size={size}
                placeholder="Start typing an address..."
                slotProps={{
                  inputLabel: {
                    ref: labelRef,
                  },
                }}
              />
            )}
            renderOption={(props, option) => {
              const { key, ...otherProps } = props;
              const label = _.isString(option) ? option : _.get(option, 'matched_address');
              return (
                <li key={key} {...otherProps}>
                  {label}
                </li>
              );
            }}
            noOptionsText="No addresses found"
          />
        </Box>
        <Box flex={1} minWidth={250}>
          {addressLoading ? (
            <Skeleton
              variant="rectangular"
              height={getSkeletonHeight(size)}
              sx={{ borderRadius: 1 }}
            />
          ) : (
            <AddressField
              name={`${prefix}.address_2`}
              label="Address 2"
              size={size}
              autoComplete="address-line2"
            />
          )}
        </Box>
      </Stack>

      <Stack direction="row" spacing={2} flexWrap="wrap">
        <Box flex={1} minWidth={200}>
          {addressLoading ? (
            <Skeleton
              variant="rectangular"
              height={getSkeletonHeight(size)}
              sx={{ borderRadius: 1 }}
            />
          ) : (
            <CityField
              name={`${prefix}.city`}
              label={`City ${isRequired ? '*' : ''}`}
              size={size}
              autoComplete="address-level2"
            />
          )}
        </Box>
        <Box flex={1} minWidth={200}>
          {addressLoading ? (
            <Skeleton
              variant="rectangular"
              height={getSkeletonHeight(size)}
              sx={{ borderRadius: 1 }}
            />
          ) : (
            renderStateField(isStateDropDown, prefix, isRequired, size)
          )}
        </Box>
        <Box flex={1} minWidth={200}>
          {addressLoading ? (
            <Skeleton
              variant="rectangular"
              height={getSkeletonHeight(size)}
              sx={{ borderRadius: 1 }}
            />
          ) : (
            <ZipCodeField
              name={`${prefix}.zip_code`}
              label={`Zip Code ${isRequired ? '*' : ''}`}
              size={size}
              autoComplete="postal-code"
            />
          )}
        </Box>
      </Stack>
    </Stack>
  );
};
