import type { Theme, SxProps } from '@mui/material';

import React from 'react';
import { m } from 'framer-motion';

import { Button, Container, Typography } from '@mui/material';

import { useRouter } from 'src/routes/hooks';

import { ForbiddenIllustration } from 'src/assets/illustrations';

import { varBounce, MotionContainer } from 'src/components/animate';

import { useAuthContext } from '../hooks';

interface RoleAccessGuardProps {
  role: 'super_admin' | 'admin';
  children: React.ReactNode;
  sx?: SxProps<Theme>;
}

export function RoleAccessGuard({ role, children, sx }: Readonly<RoleAccessGuardProps>) {
  const { user } = useAuthContext();
  const router = useRouter();
  const isSuperAdmin = user?.user?.super_admin ?? false;

  if (role === 'admin' && !isSuperAdmin) {
    // Regular admin access - allow access
    return <>{children}</>;
  } else if (role === 'super_admin' && isSuperAdmin) {
    return <>{children}</>;
  } else if (role === 'admin' && isSuperAdmin) {
    // Super admin can access admin pages
    return <>{children}</>;
  }

  return (
    <Container
      component={MotionContainer}
      sx={[{ textAlign: 'center' }, ...(Array.isArray(sx) ? sx : [sx])]}
    >
      <m.div variants={varBounce('in')}>
        <Typography variant="h3" sx={{ mb: 2 }}>
          Permission denied
        </Typography>
      </m.div>

      <m.div variants={varBounce('in')}>
        <Typography sx={{ color: 'text.secondary' }}>
          You do not have permission to access this page.
        </Typography>
      </m.div>

      <m.div variants={varBounce('in')}>
        <ForbiddenIllustration sx={{ my: { xs: 5, sm: 10 } }} />
      </m.div>

      <m.div variants={varBounce('in')}>
        <Button variant="contained" onClick={() => router.back()}>
          Go Back
        </Button>
      </m.div>
    </Container>
  );
}
