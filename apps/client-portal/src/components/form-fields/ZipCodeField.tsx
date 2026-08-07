import type { TextFieldProps } from '@mui/material';

import { useController } from 'react-hook-form';

import { RHFTextField } from '../hook-form';
import { LabelWithIcon } from '../LabelWithIcon';
import { useLabelShrink } from '../../hooks/useLabelShrink';
import { validateZipCodeInput, getZipCodeInputProps } from '../../utils/form-validations';

export type ZipCodeFieldProps = Omit<TextFieldProps, 'name' | 'onChange' | 'value' | 'label'> & {
  name: string;
  label?: string;
};

export const ZipCodeField = ({ name, label, ...other }: ZipCodeFieldProps) => {
  const { field } = useController({ name });
  const inputProps = getZipCodeInputProps();
  const { shrink, labelRef } = useLabelShrink();

  const handleChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const input = event.target;
    const cursorPosition = input.selectionStart;
    const formatted = validateZipCodeInput(event.target.value);

    field.onChange(formatted);

    requestAnimationFrame(() => {
      if (cursorPosition !== null) {
        input.setSelectionRange(cursorPosition, cursorPosition);
      }
    });
  };

  return (
    <RHFTextField
      {...other}
      name={name}
      label={
        <LabelWithIcon
          label={label || 'Zip Code'}
          showIcon={shrink}
          title="Zip Code must be in format XXXXX"
        />
      }
      value={field.value || ''}
      onChange={handleChange}
      slotProps={{
        input: inputProps.inputProps,
        htmlInput: {
          maxLength: inputProps.inputProps.maxLength,
        },
        inputLabel: {
          ref: labelRef,
        },
      }}
    />
  );
};
