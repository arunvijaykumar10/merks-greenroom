import type { TextFieldProps } from '@mui/material';

import _ from 'lodash';
import { useController } from 'react-hook-form';

import { getPhoneNumberInputProps, validatePhoneNumberInput } from 'src/utils/form-validations';

import { RHFTextField } from '../hook-form';
import { LabelWithIcon } from '../LabelWithIcon';
import { useLabelShrink } from '../../hooks/useLabelShrink';

export type PhoneFieldProps = Omit<TextFieldProps, 'name' | 'onChange' | 'value' | 'label'> & {
  name: string;
  label?: string;
};

export const PhoneField = ({ name, label, ...other }: PhoneFieldProps) => {
  const { field } = useController({ name });

  const { shrink, labelRef } = useLabelShrink();
  const inputProps = getPhoneNumberInputProps();

  const handleChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const inputEl = event.target;
    const rawValue = inputEl.value;

    const cursor = inputEl.selectionStart ?? 0;

    _.filter(_.split(rawValue.slice(0, cursor), ''), (char) => /\d/.test(char));

    const digitsBeforeCursor = _.size(
      _.filter(_.split(rawValue.slice(0, cursor), ''), (char) => /\d/.test(char))
    );

    const formatted = validatePhoneNumberInput(rawValue);

    field.onChange(formatted);

    requestAnimationFrame(() => {
      const newCursorPos = findCursorFromDigitIndex(formatted, digitsBeforeCursor);
      inputEl.setSelectionRange(newCursorPos, newCursorPos);
    });
  };

  return (
    <RHFTextField
      {...other}
      name={name}
      value={field.value || ''}
      onChange={handleChange}
      label={
        <LabelWithIcon
          label={label || 'Phone Number'}
          showIcon={shrink}
          title="Phone Number must be exactly 10 digits"
        />
      }
      slotProps={{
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

function findCursorFromDigitIndex(value: string, digitIndex: number) {
  let digitCount = 0;

  for (let i = 0; i < value.length; i++) {
    if (/\d/.test(value[i])) {
      digitCount++;
    }

    if (digitCount === digitIndex) {
      return i + 1;
    }
  }

  return value.length;
}
