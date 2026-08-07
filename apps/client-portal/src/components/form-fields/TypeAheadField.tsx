import _ from 'lodash';
import { useState } from 'react';
import { Controller, useFormContext } from 'react-hook-form';

import TextField from '@mui/material/TextField';
import Autocomplete, { type AutocompleteProps } from '@mui/material/Autocomplete';

type OptionType = {
  id: number | string;
  label: string;
  value: string | number;
};

type OptionValue = string | number | null | undefined | OptionType;

export type RHFTypeaheadFieldProps = {
  name: string;
  label?: string;
  helperText?: string;
  options: Array<OptionType>;
  extraAction?: (event: React.SyntheticEvent, newValue: OptionValue) => void;
  showOptionsOnClick?: boolean;
  onInputChange?: (event: React.SyntheticEvent, newInputValue: string) => string;
} & Omit<
  AutocompleteProps<string | OptionType, false, false, true>,
  'renderInput' | 'options' | 'value' | 'onChange' | 'onInputChange' | 'freeSolo'
>;

export function RHFTypeaheadField({
  name,
  label,
  options,
  helperText,
  extraAction,
  showOptionsOnClick = false,
  onInputChange,
  ...other
}: RHFTypeaheadFieldProps) {
  const { control } = useFormContext();
  const [inputValue, setInputValue] = useState('');
  const [open, setOpen] = useState(false);

  return (
    <Controller
      name={name}
      control={control}
      render={({ field, fieldState: { error } }) => {
        const getSelectedOption = (value: unknown): OptionType | null => {
          if (_.isNil(value) || value === '') return null;
          if (_.isPlainObject(value)) return value as OptionType;
          const foundOption = options.find(
            (opt) =>
              _.toString(opt.value) === _.toString(value) ||
              _.toString(opt.label) === _.toString(value)
          );
          return foundOption || null;
        };

        const selectedOption = getSelectedOption(field.value);

        const displayValue = selectedOption ? selectedOption.label : _.toString(field.value || '');

        const filteredOptions = inputValue
          ? options.filter((option) =>
              option.label.toLowerCase().includes(inputValue.toLowerCase())
            )
          : [];

        const shouldShowMenu = showOptionsOnClick
          ? open && (inputValue === '' || filteredOptions.length > 0) && options.length > 0
          : open && inputValue.length > 0 && filteredOptions.length > 0;

        return (
          <Autocomplete
            freeSolo
            options={showOptionsOnClick && inputValue === '' ? options : filteredOptions}
            value={displayValue}
            inputValue={inputValue}
            open={shouldShowMenu}
            onOpen={() => setOpen(true)}
            onClose={() => setOpen(false)}
            onChange={(event, newValue) => {
              let valueToStore: string | number | null = null;

              if (typeof newValue === 'object' && newValue && 'value' in newValue) {
                valueToStore = newValue.value;
              } else if (typeof newValue === 'string') {
                valueToStore = newValue;
              }

              field.onChange(valueToStore);
              extraAction?.(event, newValue);
              setInputValue('');
              setOpen(false);
            }}
            onInputChange={(event, newInputValue) => {
              const processedValue = onInputChange
                ? onInputChange(event, newInputValue)
                : newInputValue;
              setInputValue(processedValue);
            }}
            onBlur={() => {
              if (inputValue) {
                const matchingOption = options.find(
                  (opt) => opt.label.toLowerCase() === inputValue.toLowerCase()
                );
                field.onChange(matchingOption ? matchingOption.value : inputValue);
              }
            }}
            getOptionLabel={(option) => {
              if (typeof option === 'string') return option;
              return option.label ?? '';
            }}
            renderInput={(params) => (
              <TextField
                {...params}
                label={label}
                fullWidth
                error={!!error}
                helperText={error?.message ?? helperText}
              />
            )}
            {...other}
          />
        );
      }}
    />
  );
}
