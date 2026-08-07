import type { TextFieldProps } from '@mui/material';

import { useController } from 'react-hook-form';

import { validateCityInput } from 'src/utils/form-validations';

import { RHFTextField } from '../hook-form';
import { LabelWithIcon } from '../LabelWithIcon';
import { useLabelShrink } from '../../hooks/useLabelShrink';

export type CityFieldProps = Omit<TextFieldProps, 'label'> & {
  name: string;
  label?: string;
};

export const CityField = ({ name, label, onChange, ...other }: CityFieldProps) => {
  const { field } = useController({ name });
  const { shrink, labelRef } = useLabelShrink();

  const handleChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const input = event.target;
    const cursorPosition = input.selectionStart;
    const validated = validateCityInput(event.target.value);

    field.onChange(validated);
    onChange?.(event);

    requestAnimationFrame(() => {
      if (cursorPosition !== null) {
        input.setSelectionRange(cursorPosition, cursorPosition);
      }
    });
  };

  return (
    <RHFTextField
      name={name}
      value={field.value || ''}
      label={
        label ? (
          <LabelWithIcon
            label={label}
            showIcon={shrink}
            title={`${label} can only contain letters, spaces, apostrophes, and hyphens (max 100 characters)`}
          />
        ) : undefined
      }
      onChange={handleChange}
      slotProps={{
        htmlInput: {
          maxLength: 100,
        },
        inputLabel: {
          ref: labelRef,
        },
      }}
      {...other}
    />
  );
};
