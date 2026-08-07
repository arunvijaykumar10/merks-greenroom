import type { ReactNode } from 'react';
import type { FieldValues, UseFormReturn } from 'react-hook-form';

import { Stack } from '@mui/material';
import LoadingButton from '@mui/lab/LoadingButton';

import { Form } from 'src/components/hook-form';
import { NameField, EmailField } from 'src/components/form-fields';

interface UserFormBaseProps<T extends FieldValues> {
  formMethods: UseFormReturn<T>;
  onSubmit: (data: T) => Promise<void> | void;
  isViewMode?: boolean;
  submitButtonText: string;
  children?: ReactNode;
  showSubmitButton?: boolean;
  formId?: string;
  emailDisabled?: boolean;
  disabled?: boolean;
  onSubmittingChange?: (isSubmitting: boolean) => void;
}

export const UserFormBase = <T extends FieldValues>({
  formMethods,
  onSubmit,
  isViewMode = false,
  submitButtonText,
  children,
  showSubmitButton = true,
  formId,
  emailDisabled = false,
  disabled = false,
  onSubmittingChange,
}: UserFormBaseProps<T>) => {
  const { handleSubmit } = formMethods;

  return (
    <Form methods={formMethods} onSubmit={handleSubmit(onSubmit)} id={formId} disabled={disabled}>
      <Stack spacing={3}>
        <NameField name="first_name" label="First Name *" disabled={isViewMode} />
        <NameField name="last_name" label="Last Name *" disabled={isViewMode} />
        <EmailField name="email" label="Email *" disabled={isViewMode || emailDisabled} />

        {children}

        {!isViewMode && showSubmitButton && (
          <Stack sx={{ mt: 'auto' }}>
            <LoadingButton type="submit" variant="contained" color="primary" fullWidth>
              {submitButtonText}
            </LoadingButton>
          </Stack>
        )}
      </Stack>
    </Form>
  );
};
