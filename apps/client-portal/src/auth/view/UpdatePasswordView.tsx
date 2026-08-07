import { z as zod } from 'zod';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useState, useEffect, useCallback } from 'react';
import { useBoolean, useCountdownSeconds } from 'minimal-shared/hooks';

import Box from '@mui/material/Box';
import { Card, Alert } from '@mui/material';
import IconButton from '@mui/material/IconButton';
import LoadingButton from '@mui/lab/LoadingButton';
import InputAdornment from '@mui/material/InputAdornment';

import { paths } from 'src/routes/paths';
import { useRouter, useSearchParams } from 'src/routes/hooks';

import { useLoginMutation, usePasswordResetMutation } from 'src/pages/common/auth/api';

import { Iconify } from 'src/components/iconify';
import { Form, RHFCode, RHFTextField } from 'src/components/hook-form';

import { useAuthContext } from '../hooks';
import { getErrorMessage } from '../utils';
import { FormHead } from '../components/form-head';
import { FormReturnLink } from '../components/form-return-link';
import { FormResendCode } from '../components/form-resend-code';
import { resetPassword, updatePassword, handleCompleteNewPassword } from '../context';

// ----------------------------------------------------------------------

export type UpdatePasswordSchemaType = zod.infer<typeof UpdatePasswordSchema>;

export const UpdatePasswordSchema = zod
  .object({
    code: zod.string().optional(),
    email: zod
      .string()
      .min(1, { message: 'Email is required!' })
      .email({ message: 'Email must be a valid email address!' }),
    password: zod
      .string()
      .min(1, { message: 'Password is required!' })
      .min(6, { message: 'Password must be at least 6 characters!' }),
    confirmPassword: zod.string().min(1, { message: 'Confirm password is required!' }),
  })
  .refine(
    (data) => {
      if (!data.confirmPassword) return true; // Don't show mismatch error if confirmPassword is empty
      return data.password === data.confirmPassword;
    },
    {
      message: 'Passwords do not match!',
      path: ['confirmPassword'],
    }
  );

// ----------------------------------------------------------------------

export default function UpdatePasswordView() {
  const router = useRouter();

  const { checkUserSession } = useAuthContext();
  const [login] = useLoginMutation();
  const [passwordReset] = usePasswordResetMutation();
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const searchParams = useSearchParams();

  const email = searchParams.get('email');
  const isNewPassword = searchParams.get('newPassword') === 'true';

  const showPassword = useBoolean();

  const countdown = useCountdownSeconds(5);

  const defaultValues: UpdatePasswordSchemaType = {
    code: isNewPassword ? undefined : '',
    email: email || '',
    password: '',
    confirmPassword: '',
  };

  const methods = useForm<UpdatePasswordSchemaType>({
    resolver: zodResolver(UpdatePasswordSchema),
    mode: 'onChange',
    defaultValues,
  });

  const {
    watch,
    handleSubmit,
    formState: { isSubmitting },
  } = methods;

  const values = watch();

  const onSubmit = handleSubmit(async (data) => {
    try {
      if (isNewPassword) {
        await handleCompleteNewPassword(data.password);

        // Send password reset success email for new users
        try {
          await passwordReset({ email: data.email });
        } catch (emailError) {
          console.error('Failed to send password reset success email:', emailError);
        }

        await login({ email: data.email });
        await checkUserSession?.();
        router.push(paths.app.dashboard);
      } else {
        await updatePassword({
          username: data.email,
          confirmationCode: data.code || '',
          newPassword: data.password,
        });

        // Send password reset success email
        try {
          await passwordReset({ email: data.email });
        } catch (emailError) {
          console.error('Failed to send password reset success email:', emailError);
        }

        router.push(paths.auth.signIn);
      }
    } catch (error) {
      console.error(error);
      const feedbackMessage = getErrorMessage(error);
      setErrorMessage(feedbackMessage);
    }
  });

  const handleResendCode = useCallback(async () => {
    if (!countdown.isCounting) {
      try {
        countdown.reset();
        countdown.start();

        await resetPassword({ username: values.email });
      } catch (error) {
        console.error(error);
      }
    }
  }, [countdown, values.email]);

  useEffect(() => {
    const subscription = methods.watch((formValues, { name }) => {
      // Trigger validation for both password fields when either changes
      if (name === 'password' || name === 'confirmPassword') {
        methods.trigger(['password', 'confirmPassword']);
      }
    });

    return () => subscription.unsubscribe();
  }, [methods]);

  const renderForm = () => (
    <Box sx={{ gap: 3, display: 'flex', flexDirection: 'column' }}>
      <RHFTextField
        name="email"
        label="Email address"
        placeholder="example@gmail.com"
        slotProps={{ inputLabel: { shrink: true } }}
        disabled
      />

      {!isNewPassword && <RHFCode name="code" />}

      <RHFTextField
        name="password"
        label="Password"
        placeholder="6+ characters"
        type={showPassword.value ? 'text' : 'password'}
        slotProps={{
          inputLabel: { shrink: true },
          input: {
            endAdornment: (
              <InputAdornment position="end">
                <IconButton onClick={showPassword.onToggle} edge="end">
                  <Iconify icon={showPassword.value ? 'solar:eye-bold' : 'solar:eye-closed-bold'} />
                </IconButton>
              </InputAdornment>
            ),
          },
        }}
      />

      <RHFTextField
        name="confirmPassword"
        label="Confirm new password"
        type={showPassword.value ? 'text' : 'password'}
        slotProps={{
          inputLabel: { shrink: true },
          input: {
            endAdornment: (
              <InputAdornment position="end">
                <IconButton onClick={showPassword.onToggle} edge="end">
                  <Iconify icon={showPassword.value ? 'solar:eye-bold' : 'solar:eye-closed-bold'} />
                </IconButton>
              </InputAdornment>
            ),
          },
        }}
      />

      <LoadingButton
        fullWidth
        size="large"
        type="submit"
        variant="contained"
        loading={isSubmitting}
        loadingIndicator="Update password..."
      >
        Update password
      </LoadingButton>
    </Box>
  );

  return (
    <Box
      sx={{
        display: 'flex',
        justifyContent: 'center',
        alignItems: 'center',
        bgcolor: 'background.default',
        height: '100dvh',
      }}
    >
      <Card sx={{ width: '100%', maxWidth: 700, p: 5 }}>
        <FormHead
          title={isNewPassword ? 'Set New Password' : 'Request sent successfully!'}
          description={
            isNewPassword
              ? 'Please set a new password for your account.'
              : `We've sent a 6-digit confirmation email to your email. \nPlease enter the code in below box to verify your email.`
          }
        />

        {!!errorMessage && (
          <Alert severity="error" sx={{ mb: 3 }}>
            {errorMessage}
          </Alert>
        )}

        <Form methods={methods} onSubmit={onSubmit}>
          {renderForm()}
        </Form>

        {!isNewPassword && (
          <FormResendCode
            onResendCode={handleResendCode}
            value={countdown.value}
            disabled={countdown.isCounting}
          />
        )}

        <FormReturnLink href={paths.auth.signIn} />
      </Card>
    </Box>
  );
}
