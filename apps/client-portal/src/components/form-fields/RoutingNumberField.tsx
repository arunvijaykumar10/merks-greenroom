import type { TextFieldProps } from '@mui/material';

import { useController } from 'react-hook-form';

import { validateRoutingNumberInput } from 'src/utils/form-validations';

import { RHFTextField } from '../hook-form';
import { LabelWithIcon } from '../LabelWithIcon';
import { useLabelShrink } from '../../hooks/useLabelShrink';

export type RoutingNumberFieldProps = Omit<
  TextFieldProps,
  'name' | 'onChange' | 'value' | 'label'
> & {
  name: string;
  label?: string;
};

export const RoutingNumberField = ({ name, label, ...other }: RoutingNumberFieldProps) => {
  const { field } = useController({ name });
  const { shrink, labelRef } = useLabelShrink();

  const handleChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const input = event.target;
    const cursorPosition = input.selectionStart;
    const formatted = validateRoutingNumberInput(event.target.value);

    field.onChange(formatted);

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
      label={
        <LabelWithIcon
          label={label || 'Routing Number'}
          showIcon={shrink}
          title={`${label} must be 9 digits`}
        />
      }
      value={field.value || ''}
      onChange={handleChange}
      onPaste={handlePaste}
      slotProps={{
        input: {
          inputMode: 'numeric' as const,
        },
        htmlInput: {
          maxLength: 9,
          pattern: '[0-9]*',
        },
        inputLabel: {
          ref: labelRef,
        },
      }}
    />
  );
};
