import type { RHFAutocompleteProps } from 'src/components/hook-form';

import _ from 'lodash';
import { useFormContext } from 'react-hook-form';
import React, { useMemo, useEffect } from 'react';

import { RHFAutocomplete } from 'src/components/hook-form';

type CustomRHFAutoCompleteProps = RHFAutocompleteProps & {
  originalOpts?: RHFAutocompleteProps['options'];
};

export const CustomRHFAutoComplete = ({
  name,
  options,
  originalOpts = [],
  label,
  onChange,
  ...other
}: CustomRHFAutoCompleteProps) => {
  const { setValue, watch } = useFormContext();
  const value = watch(name);

  const currentValue = useMemo(() => {
    if (_.isNil(value) || _.isEmpty(_.toString(value))) return null;

    if (_.isPlainObject(value)) return value;

    const optionsToCheck = _.isEmpty(originalOpts) ? options : originalOpts;

    if (_.isString(value) && _.size(optionsToCheck) > 0) {
      return _.find(optionsToCheck, (opt) => _.toString(opt.value) === _.toString(value)) || null;
    }

    if (_.isNumber(value) && _.size(optionsToCheck) > 0) {
      return _.find(optionsToCheck, (opt) => _.toNumber(opt.value) === _.toNumber(value)) || null;
    }

    return null;
  }, [value, options, originalOpts]);

  useEffect(() => {
    if (_.isPlainObject(currentValue) && (_.isString(value) || _.isNumber(value))) {
      setValue(name, currentValue, { shouldValidate: true, shouldDirty: true });
    }
  }, [currentValue, value, setValue, name]);

  const handleChange = (event: any, newValue: any, reason: any, details: any) => {
    setValue(name, newValue, { shouldValidate: true, shouldDirty: true });
    if (onChange) {
      onChange(event, newValue, reason, details);
    }
  };

  return (
    <RHFAutocomplete
      name={name}
      options={options}
      value={currentValue}
      label={label}
      aria-label={`RHF AutoComplete With ${name}`}
      getOptionLabel={(option) => {
        if (!option) return '';
        return typeof option === 'object' ? option.label || '' : String(option);
      }}
      onChange={handleChange}
      {...other}
    />
  );
};
