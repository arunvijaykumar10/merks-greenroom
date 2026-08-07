import type { TextFieldProps } from '@mui/material';

import { useController } from 'react-hook-form';

import { validateAddressInput } from 'src/utils/form-validations';

import { RHFTextField } from '../hook-form';
import { LabelWithIcon } from '../LabelWithIcon';
import { useLabelShrink } from '../../hooks/useLabelShrink';

export type AddressFieldProps = Omit<TextFieldProps, 'label'> & {
  name: string;
  label?: string;
};

export const AddressField = ({ name, label, onChange, ...other }: AddressFieldProps) => {
  const { field } = useController({ name });
  const { shrink, labelRef } = useLabelShrink();

  const handleChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const validated = validateAddressInput(event.target.value);
    field.onChange(validated);
    onChange?.(event);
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
            title={
              label.includes('2')
                ? `${label} can only contain letters, numbers, spaces, and -,/#.'& characters (max 60 characters)`
                : `${label} must contain at least one alphabet and can only contain letters, numbers, spaces, and ()-,/#.'& characters (max 60 characters)`
            }
          />
        ) : undefined
      }
      onChange={handleChange}
      slotProps={{
        htmlInput: {
          maxLength: 60,
        },
        inputLabel: {
          ref: labelRef,
        },
      }}
      {...other}
    />
  );
};
