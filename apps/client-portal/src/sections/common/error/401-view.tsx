import { m } from 'framer-motion';

import { Button } from '@mui/material';
import Container from '@mui/material/Container';
import Typography from '@mui/material/Typography';

import { SimpleLayout } from 'src/layouts/simple';
import { UnauthorizedIllustration } from 'src/assets/illustrations';

import { varBounce, MotionContainer } from 'src/components/animate';

import { useAuthContext } from 'src/auth/hooks';

// ----------------------------------------------------------------------

export function View401() {
  const { logout } = useAuthContext();

  return (
    <SimpleLayout
      slotProps={{
        content: { compact: true },
      }}
    >
      <Container component={MotionContainer}>
        <m.div variants={varBounce('in')}>
          <Typography variant="h3" sx={{ mb: 2 }}>
            Account Inactive
          </Typography>
        </m.div>

        <m.div variants={varBounce('in')}>
          <Typography sx={{ color: 'text.secondary' }}>
            Your account is inactive. Contact the administrator or sign in with an active account to
            continue.
          </Typography>
        </m.div>

        <m.div variants={varBounce('in')}>
          <UnauthorizedIllustration sx={{ my: { xs: 5, sm: 10 } }} />
        </m.div>

        <Button onClick={logout} size="large" variant="contained">
          Go to home
        </Button>
      </Container>
    </SimpleLayout>
  );
}
