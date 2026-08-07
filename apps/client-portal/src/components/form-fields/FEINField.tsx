import type { TextFieldProps } from '@mui/material';

import { useRef, useState, useEffect } from 'react';
import { useController, useFormContext } from 'react-hook-form';

import { RHFTextField } from '../hook-form';
import { LabelWithIcon } from '../LabelWithIcon';
import { useLabelShrink } from '../../hooks/useLabelShrink';
import { useValidateFeinMutation } from '../../pages/common/companies/api';
import {
  validateFEINInput,
  getFEINInputProps,
  validateFEINAsync,
} from '../../utils/form-validations';

export type FEINFieldProps = Omit<TextFieldProps, 'name' | 'onChange' | 'value' | 'label'> & {
  name: string;
  label?: string;
  companyId?: number;
  skipFeinExistenceCheck?: boolean;
};

export const FEINField = ({
  name,
  label,
  companyId,
  skipFeinExistenceCheck = false,
  ...other
}: FEINFieldProps) => {
  const { field, fieldState } = useController({ name });
  const { setError, clearErrors } = useFormContext();
  const [validateFein] = useValidateFeinMutation();
  const [isValidating, setIsValidating] = useState(false);
  const inputProps = getFEINInputProps();
  const { shrink, labelRef } = useLabelShrink();
  const previousValueRef = useRef(field.value);

  const handleChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const input = event.target;
    const cursorPosition = input.selectionStart || 0;
    const oldValue = field.value || '';
    const formatted = validateFEINInput(event.target.value);

    field.onChange(formatted);

    if (fieldState.error?.message?.includes('already exists')) {
      clearErrors(name);
    }

    requestAnimationFrame(() => {
      let newCursorPos = cursorPosition;
      const oldHyphensBeforeCursor = (oldValue.slice(0, cursorPosition).match(/-/g) || []).length;
      const newHyphensBeforeCursor = (formatted.slice(0, cursorPosition).match(/-/g) || []).length;
      newCursorPos += newHyphensBeforeCursor - oldHyphensBeforeCursor;

      input.setSelectionRange(newCursorPos, newCursorPos);
    });
  };

  useEffect(() => {
    if (field.value === previousValueRef.current) {
      return undefined;
    }

    previousValueRef.current = field.value;

    const timeoutId = setTimeout(async () => {
      if (field.value?.length === 10 && !skipFeinExistenceCheck) {
        setIsValidating(true);
        try {
          const error = await validateFEINAsync({
            value: field.value,
            label: label || 'FEIN',
            validateFeinMutation: validateFein,
            companyId,
          });

          if (error) {
            setError(name, { type: 'manual', message: error });
          } else {
            clearErrors(name);
          }
        } catch (err) {
          console.error('FEIN validation error:', err);
        } finally {
          setIsValidating(false);
        }
      }
    }, 500);

    return () => clearTimeout(timeoutId);
  }, [
    field.value,
    validateFein,
    companyId,
    name,
    label,
    setError,
    clearErrors,
    skipFeinExistenceCheck,
  ]);

  return (
    <RHFTextField
      {...other}
      name={name}
      value={field.value || ''}
      onChange={handleChange}
      label={
        <LabelWithIcon
          label={label || 'FEIN'}
          showIcon={shrink}
          title="Employer Identification Number must be in the format XX-XXXXXXX"
        />
      }
      slotProps={{
        input: {
          ...inputProps.inputProps,
          'aria-busy': isValidating,
        },
        htmlInput: {
          maxLength: inputProps.inputProps.maxLength,
        },
        inputLabel: {
          ref: labelRef,
        },
      }}
      helperText={isValidating ? 'Validating FEIN...' : fieldState.error?.message}
      error={!!fieldState.error}
    />
  );
};
