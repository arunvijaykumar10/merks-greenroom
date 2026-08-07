import type { LoginErrorResponse } from 'src/pages/common/auth/types';

import { z as zod } from 'zod';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';

import Box from '@mui/material/Box';
import { Card } from '@mui/material';
import Link from '@mui/material/Link';
import Alert from '@mui/material/Alert';
import LoadingButton from '@mui/lab/LoadingButton';

import { paths } from 'src/routes/paths';
import { useRouter } from 'src/routes/hooks';
import { RouterLink } from 'src/routes/components';

import { useLoginMutation } from 'src/pages/common/auth/api';

import { Form } from 'src/components/hook-form';
import { EmailField } from 'src/components/form-fields';

import { useAuthContext } from '../hooks';
import { getErrorMessage } from '../utils';
import { signOut, handleSignIn } from '../context';
import { FormHead } from '../components/form-head';
import { PasswordField } from './components/PasswordField';

// ----------------------------------------------------------------------

export type SignInSchemaType = zod.infer<typeof SignInSchema>;

export const SignInSchema = zod.object({
  email: zod
    .string()
    .min(1, { message: 'Email is required!' })
    .email({ message: 'Email must be a valid email address!' }),
  password: zod
    .string()
    .min(1, { message: 'Password is required!' })
    .min(6, { message: 'Password must be at least 6 characters!' }),
});

// ----------------------------------------------------------------------

export default function SignInView() {
  const router = useRouter();

  const { checkUserSession } = useAuthContext();

  const [login] = useLoginMutation();

  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const defaultValues: SignInSchemaType = {
    email: '',
    password: '',
  };

  const methods = useForm<SignInSchemaType>({
    resolver: zodResolver(SignInSchema),
    defaultValues,
  });

  const {
    handleSubmit,
    formState: { isSubmitting },
  } = methods;

  const onSubmit = handleSubmit(async (data) => {
    try {
      const result = await handleSignIn(data.email, data.password);

      if (result.status === 'ERROR') {
        setErrorMessage(result.error || null);
        return;
      }

      if (result.status === 'NEW_PASSWORD_REQUIRED') {
        router.push(
          `${paths.auth.updatePassword}?newPassword=true&email=${encodeURIComponent(data.email)}`
        );
        return;
      }

      if (result.status === 'SIGNED_IN') {
        try {
          await login({ email: data.email }).unwrap();
          await checkUserSession?.();
        } catch (error) {
          console.error(error);
          const feedbackMessage = (error as LoginErrorResponse).data.message;
          setErrorMessage(feedbackMessage);
          await signOut();
          return;
        }
      }
    } catch (error) {
      console.error(error);
      const feedbackMessage = getErrorMessage(error);
      setErrorMessage(feedbackMessage);
    }
  });

  const renderForm = () => (
    <Box sx={{ gap: 3, display: 'flex', flexDirection: 'column' }}>
      <EmailField name="email" label="Email address" placeholder="Email Address" isShrink />

      <Box sx={{ gap: 1.5, display: 'flex', flexDirection: 'column' }}>
        <Link
          component={RouterLink}
          href={paths.auth.resetPassword}
          variant="body2"
          color="inherit"
          sx={{ alignSelf: 'flex-end' }}
        >
          Forgot password?
        </Link>

        <PasswordField name="password" label="Password" placeholder="Password" />
      </Box>

      <LoadingButton
        fullWidth
        color="inherit"
        size="large"
        type="submit"
        variant="contained"
        loading={isSubmitting}
        loadingIndicator="Sign in..."
      >
        Sign in
      </LoadingButton>
    </Box>
  );

  return (
    <Box
      sx={{
        display: 'flex',
        justifyContent: 'center',
        alignItems: 'center',
        height: '100vh',
        bgcolor: 'background.default',
      }}
    >
      <Card sx={{ width: '100%', maxWidth: 700, p: 5 }}>
        <FormHead
          title="Sign in to your account"
          description={
            <>
              {`Don’t have an account? `}
              <Link component={RouterLink} href={paths.auth.signUp} variant="subtitle2">
                Get started
              </Link>
            </>
          }
          sx={{ textAlign: { xs: 'center', md: 'left' } }}
        />

        {!!errorMessage && (
          <Alert severity="error" sx={{ mb: 3 }}>
            {errorMessage}
          </Alert>
        )}

        <Form methods={methods} onSubmit={onSubmit}>
          {renderForm()}
        </Form>
      </Card>
    </Box>
  );
}
