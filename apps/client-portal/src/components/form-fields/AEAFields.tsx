import type { TextFieldProps } from '@mui/material';

import { useController } from 'react-hook-form';

import {
  validateAEAEmployerIdInput,
  validateAEARepresentativeInput,
  validateAEAProductionTitleInput,
} from 'src/utils/form-validations';

import { RHFTextField } from '../hook-form';

export type AEAFieldProps = TextFieldProps & {
  name: string;
};

export const AEAEmployerIdField = ({ name, onChange, ...other }: AEAFieldProps) => {
  const { field } = useController({ name });

  const handleChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const input = event.target;
    const cursorPosition = input.selectionStart;
    const validated = validateAEAEmployerIdInput(event.target.value);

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
      onChange={handleChange}
      slotProps={{
        htmlInput: {
          maxLength: 15,
        },
      }}
      {...other}
    />
  );
};

export const AEARepresentativeField = ({ name, onChange, ...other }: AEAFieldProps) => {
  const { field } = useController({ name });

  const handleChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const input = event.target;
    const cursorPosition = input.selectionStart;
    const validated = validateAEARepresentativeInput(event.target.value);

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
      onChange={handleChange}
      slotProps={{
        htmlInput: {
          maxLength: 150,
        },
      }}
      {...other}
    />
  );
};

export const AEAProductionTitleField = ({ name, onChange, ...other }: AEAFieldProps) => {
  const { field } = useController({ name });

  const handleChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const input = event.target;
    const cursorPosition = input.selectionStart;
    const validated = validateAEAProductionTitleInput(event.target.value);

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
      onChange={handleChange}
      slotProps={{
        htmlInput: {
          maxLength: 150,
        },
      }}
      {...other}
    />
  );
};
