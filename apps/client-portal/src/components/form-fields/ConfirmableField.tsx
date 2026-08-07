import React, { useEffect } from 'react';
import { useFormContext } from 'react-hook-form';

type ConfirmableFieldProps = {
  field: React.ComponentType<any>;
  fieldProps: { name: string; label?: string; [key: string]: any };
};

export const ConfirmableField = ({ field: FieldComponent, fieldProps }: ConfirmableFieldProps) => {
  const { watch, setError, clearErrors } = useFormContext();
  const { name, label } = fieldProps;

  const value = watch(name);
  const confirmValue = watch(`confirm_${name}`);

  useEffect(() => {
    if (value && !confirmValue) {
      setError(
        `confirm_${name}`,
        {
          type: 'custom',
          message: `Confirm ${label} is required`,
        },
        { shouldFocus: true }
      );
    } else if (!value && confirmValue) {
      setError(
        name,
        {
          type: 'custom',
          message: `${label} is required`,
        },
        { shouldFocus: true }
      );
    } else if (value && confirmValue && confirmValue !== value) {
      setError(
        `confirm_${name}`,
        {
          type: 'custom',
          message: `${label} does not match`,
        },
        { shouldFocus: true }
      );
    } else if (value && confirmValue && confirmValue === value) {
      clearErrors([name, `confirm_${name}`]);
    }
  }, [value, confirmValue, name, setError, clearErrors, label]);

  const confirmFieldProps = {
    ...fieldProps,
    name: `confirm_${name}`,
    label: `Confirm ${label}`,
    isConfirmField: true,
  };

  return (
    <>
      <FieldComponent {...fieldProps} />

      <FieldComponent {...confirmFieldProps} />
    </>
  );
};
