import type { FormValues } from 'src/types/common';

import { useState, useEffect, useCallback } from 'react';

import { Box, Card, Alert, Typography } from '@mui/material';

import { paths } from 'src/routes/paths';
import { useRouter } from 'src/routes/hooks';

import { useRegisterMutation } from 'src/pages/common/auth/api';

import { toast } from 'src/components/snackbar';

import { FormReturnLink } from '../components/form-return-link';
import { RegistrationForm } from './components/RegistrationForm';

const STORAGE_KEY = 'registration_data';

const removeLocalStorageItems = () => {
  localStorage.removeItem(STORAGE_KEY);
  localStorage.removeItem('registration_form_values');
  localStorage.removeItem('registration_user_verified');
  localStorage.removeItem('registration_otp_verified');
};

export default function SignUpView() {
  const [formData, setFormData] = useState<FormValues>(() => {
    const savedData = localStorage.getItem(STORAGE_KEY);
    return savedData ? JSON.parse(savedData) : {};
  });

  const [registrationError, setRegistrationError] = useState<string | null>(null);
  const [register, registrationResult] = useRegisterMutation();

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(formData));
  }, [formData]);

  const router = useRouter();

  const handleSubmit = useCallback(
    async (formValues: FormValues) => {
      try {
        const registrationData = {
          company: {
            name: formValues.entity_name,
            company_type: formValues.entity_type,
            ...(formValues.entity_type === 'Limited Liability Company' && {
              company_sub_type:
                typeof formValues.entity_sub_type === 'object'
                  ? formValues.entity_sub_type?.value
                  : formValues.entity_sub_type,
            }),
            fein: formValues.fein,
          },
          user_profile: {
            first_name: formValues.first_name,
            last_name: formValues.last_name,
            email: formValues.email_address,
            active: true,
          },
          role: {
            id: formValues.roles?.id,
          },
        };

        setFormData(registrationData);
        await register(registrationData);
      } catch (error) {
        console.error('Registration error:', error);
        setRegistrationError(
          error instanceof Error ? error.message : 'An error occurred during registration'
        );
      }
    },
    [register]
  );

  useEffect(() => {
    if (registrationResult.isSuccess) {
      removeLocalStorageItems();
      toast.success('Registration successful! Please sign in.');

      router.push('/auth/sign-in');
    } else if (registrationResult.isError) {
      const errorData = registrationResult.error as {
        data?: { errors?: string[]; message?: string };
      };
      const errorMessage =
        errorData?.data?.errors?.[0] ||
        errorData?.data?.message ||
        'Registration failed. Please try again.';

      if (!errorMessage.toLowerCase().includes('fein')) {
        toast.error(errorMessage);
      }
    }
  }, [registrationResult.isSuccess, registrationResult.isError, registrationResult.error, router]);

  return (
    <Box
      sx={{
        minHeight: '100vh',
        display: 'flex',
        justifyContent: 'center',
        alignItems: 'center',
        bgcolor: 'background.default',
        px: 2,
      }}
    >
      <Card sx={{ width: '100%', maxWidth: 800, p: 5 }}>
        <Typography variant="h4" textAlign="center" fontWeight="bold" color="primary" gutterBottom>
          Registration
        </Typography>

        {registrationError && (
          <Alert severity="error" onClose={() => setRegistrationError(null)}>
            {registrationError}
          </Alert>
        )}

        <RegistrationForm onSubmit={handleSubmit} formData={formData} />
        <FormReturnLink href={paths.auth.signIn} onClick={() => removeLocalStorageItems()} />
      </Card>
    </Box>
  );
}
