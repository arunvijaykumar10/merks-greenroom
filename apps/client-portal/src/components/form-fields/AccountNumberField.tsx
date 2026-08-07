import type { TextFieldProps } from '@mui/material';

import { useController } from 'react-hook-form';

import { validateAccountNumberInput, getAccountNumberInputProps } from 'src/utils/form-validations';

import { RHFTextField } from '../hook-form';
import { LabelWithIcon } from '../LabelWithIcon';
import { useLabelShrink } from '../../hooks/useLabelShrink';

export type AccountNumberFieldProps = Omit<TextFieldProps, 'label' | 'onFocus' | 'onBlur'> & {
  name: string;
  label: string;
  isConfirmationField?: boolean;
};

export const AccountNumberField = ({
  name,
  label,
  isConfirmationField: isConfirmField = false,
  onChange,
  ...other
}: AccountNumberFieldProps) => {
  const { field } = useController({ name });
  const inputProps = getAccountNumberInputProps();
  const { shrink, labelRef } = useLabelShrink();

  const handleChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const input = event.target;
    const cursorPosition = input.selectionStart;
    const formatted = validateAccountNumberInput(event.target.value);

    field.onChange(formatted);
    onChange?.(event);

    requestAnimationFrame(() => {
      if (cursorPosition !== null) {
        input.setSelectionRange(cursorPosition, cursorPosition);
      }
    });
  };

  const handlePaste = (event: React.ClipboardEvent<HTMLInputElement>) => {
    event.preventDefault();
  };

  return (
    <RHFTextField
      {...other}
      name={name}
      value={field.value || ''}
      onChange={handleChange}
      onPaste={handlePaste}
      label={
        <LabelWithIcon
          label={label}
          showIcon={shrink}
          title={isConfirmField ? `Must match with ${label}` : `${label} can be up to 17 digits`}
        />
      }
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
