import type { FormProps } from 'src/auth/types';
import type { FormValues } from 'src/types/common';

import React, { useState, useCallback } from 'react';

import { Alert, Stack } from '@mui/material';
import LoadingButton from '@mui/lab/LoadingButton';

import { Form } from 'src/components/hook-form';
import { Scrollbar } from 'src/components/scrollbar';

import { signUp, confirmSignUp, resendSignUpCode } from 'src/auth/context';
import {
  preserveFormData,
  clearFailedRegistration,
  getFailedRegistrationState,
  setFailedRegistrationState,
  getRegistrationErrorMessage,
} from 'src/auth/utils/registration-utils';

import { STORAGE_KEYS } from '../constants';
import { useFeinValidation } from './useFeinValidation';
import { OtpVerificationForm } from './OtpVerificationForm';
import { useRegistrationForm } from './useRegistrationForm';
import { RegistrationFormFields } from './RegistrationFormFields';

export const RegistrationForm = ({ onSubmit, formData }: FormProps) => {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const { validateFeinValue, validationError, clearValidationError, isValidating } =
    useFeinValidation();

  const { methods, isUserVerified, setIsUserVerified, isOtpVerified, setIsOtpVerified } =
    useRegistrationForm(formData);

  const handleFinalSubmission = useCallback(async () => {
    const formValues = methods.getValues();
    try {
      setIsSubmitting(true);
      setErrorMessage(null);
      await onSubmit(formValues);
    } catch (error) {
      console.error('Error submitting form:', error);
      const errorMsg =
        error instanceof Error ? error.message : 'Failed to submit form. Please try again.';
      setErrorMessage(errorMsg);
    } finally {
      setIsSubmitting(false);
    }
  }, [methods, onSubmit]);

  const handleSignUp = useCallback(async () => {
    try {
      setIsSubmitting(true);
      setErrorMessage(null);
      const formValues = methods.getValues();

      await signUp({
        username: formValues.email_address,
        password: formValues.password,
        firstName: formValues.first_name,
        lastName: formValues.last_name,
        companyName: formValues.entity_name,
        companyType: formValues.entity_type,
        roleId: formValues.roles.value || 1,
        fein: formValues.fein,
      });

      setIsUserVerified(true);
      setFailedRegistrationState('clear');
    } catch (error) {
      console.error('Error signing up user:', error);
      const errorMsg =
        error instanceof Error ? error.message : 'Failed to create account. Please try again.';

      if (errorMsg.includes('already exists') && errorMsg.includes('email')) {
        setFailedRegistrationState('email');
        const friendlyErrorMsg = getRegistrationErrorMessage(error);
        setErrorMessage(friendlyErrorMsg);
        return;
      }

      try {
        const savedValues = localStorage.getItem(STORAGE_KEYS.FORM_VALUES);
        const parsed = savedValues ? JSON.parse(savedValues) : {};
        preserveFormData(parsed);
        localStorage.removeItem(STORAGE_KEYS.USER_VERIFIED);
        localStorage.removeItem(STORAGE_KEYS.OTP_VERIFIED);
      } catch (e) {
        console.warn('Failed to parse registration_form_values:', e);
      }

      const friendlyErrorMsg = getRegistrationErrorMessage(error);
      setErrorMessage(friendlyErrorMsg);
      throw error;
    } finally {
      setIsSubmitting(false);
    }
  }, [methods, setIsUserVerified]);

  const handleOtpVerification = useCallback(async () => {
    try {
      setIsSubmitting(true);
      setErrorMessage(null);
      const formValues = methods.getValues();

      await confirmSignUp({
        username: formValues.email_address,
        confirmationCode: formValues.code,
      });

      setIsOtpVerified(true);
      await handleFinalSubmission();
    } catch (error) {
      console.error('Error verifying OTP:', error);
      const errorMsg =
        error instanceof Error ? error.message : 'Invalid verification code. Please try again.';

      if (errorMsg.includes('expired')) {
        setErrorMessage('Verification code has expired. Please request a new code.');
      } else if (errorMsg.includes('not found') || errorMsg.includes('Invalid verification')) {
        methods.setError('code', {
          type: 'manual',
          message: 'Invalid verification code. Please check and try again.',
        });
      } else {
        methods.setError('code', {
          type: 'manual',
          message: errorMsg,
        });
      }
      throw error; // Re-throw to allow handleSubmission to handle the error flow
    } finally {
      setIsSubmitting(false);
    }
  }, [methods, handleFinalSubmission, setIsOtpVerified]);

  const handleResendCode = useCallback(async () => {
    try {
      setIsSubmitting(true);
      setErrorMessage(null);
      const email = methods.getValues().email_address;
      methods.setValue('code', '');
      methods.clearErrors('code');

      await resendSignUpCode({ username: email });
    } catch (error) {
      console.error('Error resending code:', error);
      const errorMsg =
        error instanceof Error ? error.message : 'Failed to resend code. Please try again.';
      setErrorMessage(errorMsg);
    } finally {
      setIsSubmitting(false);
    }
  }, [methods]);

  const handleSubmission = useCallback(
    async (_data: FormValues) => {
      const isValid = await methods.trigger();
      if (!isValid) {
        return;
      }

      try {
        if (isOtpVerified && isUserVerified) {
          await handleFinalSubmission();
        } else if (isUserVerified && !isOtpVerified) {
          await handleOtpVerification();
        } else {
          const formValues = methods.getValues();
          const isFeinValid = await validateFeinValue(formValues.fein);

          if (!isFeinValid) {
            setFailedRegistrationState('fein');
            methods.setError('fein', {
              type: 'manual',
              message: validationError || 'This FEIN is already registered with another company.',
            });
            return;
          }

          methods.clearErrors('fein');
          clearValidationError();
          setFailedRegistrationState('clear');
          await handleSignUp();
        }
      } catch (error) {
        console.error('Submission error:', error);
      }
    },
    [
      isOtpVerified,
      isUserVerified,
      handleFinalSubmission,
      handleOtpVerification,
      handleSignUp,
      methods,
      validateFeinValue,
      validationError,
      clearValidationError,
    ]
  );

  const { hasFeinError, hasEmailConflict } = getFailedRegistrationState();
  const feinFieldError = Boolean(methods.formState.errors.fein?.message);
  const showResetOption = hasEmailConflict || (hasFeinError && errorMessage?.includes('email'));

  return (
    <Form methods={methods} onSubmit={methods.handleSubmit(handleSubmission)}>
      <Scrollbar>
        <Stack spacing={3}>
          <RegistrationFormFields />

          {errorMessage && (
            <Alert severity="error" onClose={() => setErrorMessage(null)}>
              {errorMessage}
            </Alert>
          )}
          {isUserVerified && !isOtpVerified && (
            <>
              <Stack alignItems="center">
                <OtpVerificationForm email={methods.getValues().email_address} />
              </Stack>

              <Stack direction="row" spacing={2} sx={{ mt: 2 }}>
                <LoadingButton
                  fullWidth
                  size="large"
                  variant="outlined"
                  onClick={handleResendCode}
                  loading={isSubmitting}
                  loadingIndicator="Sending..."
                >
                  Resend Code
                </LoadingButton>

                <LoadingButton
                  fullWidth
                  size="large"
                  type="submit"
                  variant="contained"
                  loading={isSubmitting}
                  loadingIndicator="Verifying..."
                  disabled={!methods.watch('code')}
                >
                  Verify
                </LoadingButton>
              </Stack>
            </>
          )}

          {!isUserVerified && (
            <>
              <LoadingButton
                fullWidth
                type="submit"
                color="primary"
                size="large"
                variant="contained"
                loading={isSubmitting || isValidating}
                loadingIndicator={isValidating ? 'Validating FEIN...' : 'Creating account...'}
                disabled={feinFieldError && !hasEmailConflict}
              >
                {hasEmailConflict ? 'Continue Registration' : 'Register'}
              </LoadingButton>

              {showResetOption && (
                <LoadingButton
                  fullWidth
                  size="large"
                  variant="outlined"
                  color="warning"
                  onClick={async () => {
                    const email = methods.getValues().email_address;
                    await clearFailedRegistration(email);
                    setErrorMessage(null);
                    methods.reset();
                  }}
                >
                  Start Over with Different Email
                </LoadingButton>
              )}
            </>
          )}
        </Stack>
      </Scrollbar>
    </Form>
  );
};
