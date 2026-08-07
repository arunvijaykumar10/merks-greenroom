import type { TextFieldProps } from '@mui/material';

import { useController } from 'react-hook-form';

import { RHFTextField } from '../hook-form';
import { getIssuingAuthorityInputProps } from '../../utils/form-validations';

export type IssuingAuthorityFieldProps = Omit<TextFieldProps, 'name' | 'onChange' | 'value'> & {
  name: string;
};

export const IssuingAuthorityField = ({ name, ...other }: IssuingAuthorityFieldProps) => {
  const { field } = useController({ name });
  const inputProps = getIssuingAuthorityInputProps();

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    inputProps.onChange(e);
    field.onChange(e);
  };

  return (
    <RHFTextField
      {...other}
      name={name}
      value={field.value || ''}
      onChange={handleChange}
      onKeyDown={inputProps.onKeyDown}
      slotProps={{
        htmlInput: {
          maxLength: inputProps.inputProps.maxLength,
          style: inputProps.inputProps.style,
        },
      }}
    />
  );
};
