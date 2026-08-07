import type { TextFieldProps } from '@mui/material';

import { useController } from 'react-hook-form';

import { RHFTextField } from '../hook-form';
import { getDocumentNumberInputProps } from '../../utils/form-validations';

export type DocumentNumberFieldProps = Omit<TextFieldProps, 'name' | 'onChange' | 'value'> & {
  name: string;
};

export const DocumentNumberField = ({ name, ...other }: DocumentNumberFieldProps) => {
  const { field } = useController({ name });
  const inputProps = getDocumentNumberInputProps();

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
        },
      }}
    />
  );
};
