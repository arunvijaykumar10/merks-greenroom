import { useController } from 'react-hook-form';

import { validateNameInput } from 'src/utils/form-validations';

import { RHFTextField } from '../hook-form';

import type { RHFTextFieldProps } from '../hook-form';

export type NameFieldProps = RHFTextFieldProps & {
  allowAlphaOnly?: boolean;
  allowDigits?: boolean;
};

export const NameField = ({
  name,
  onChange,
  allowAlphaOnly = false,
  allowDigits = false,
  ...other
}: NameFieldProps) => {
  const { field } = useController({ name });

  const handleChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const input = event.target;
    const cursorPosition = input.selectionStart;
    const validated = validateNameInput(event.target.value, allowAlphaOnly, allowDigits);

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
          maxLength: 64,
        },
      }}
      {...other}
    />
  );
};
