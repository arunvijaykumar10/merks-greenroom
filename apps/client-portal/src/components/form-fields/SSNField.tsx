import type { TextFieldProps } from '@mui/material';

import { useController } from 'react-hook-form';

import { RHFTextField } from '../hook-form';
import { LabelWithIcon } from '../LabelWithIcon';
import { useLabelShrink } from '../../hooks/useLabelShrink';
import { validateSSNInput, getSSNInputProps } from '../../utils/form-validations';

export type SSNFieldProps = Omit<TextFieldProps, 'name' | 'onChange' | 'value' | 'label'> & {
  name: string;
  label?: string;
};

export const SSNField = ({ name, label, ...other }: SSNFieldProps) => {
  const { field } = useController({ name });
  const inputProps = getSSNInputProps();
  const { shrink, labelRef } = useLabelShrink();

  const handleChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const input = event.target;
    const cursorPosition = input.selectionStart || 0;
    const oldValue = field.value || '';
    const formatted = validateSSNInput(event.target.value);

    field.onChange(formatted);

    requestAnimationFrame(() => {
      let newCursorPos = cursorPosition;
      const oldHyphensBeforeCursor = (oldValue.slice(0, cursorPosition).match(/-/g) || []).length;
      const newHyphensBeforeCursor = (formatted.slice(0, cursorPosition).match(/-/g) || []).length;
      newCursorPos += newHyphensBeforeCursor - oldHyphensBeforeCursor;

      input.setSelectionRange(newCursorPos, newCursorPos);
    });
  };

  return (
    <RHFTextField
      {...other}
      name={name}
      label={
        <LabelWithIcon
          label={label || 'SSN'}
          showIcon={shrink}
          title="Social Security Number must be in format XXX-XX-XXXX. Cannot be 000-00-0000, start with 000, 666, or 9XX"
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
