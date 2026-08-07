import type { Theme, SxProps } from '@mui/material';

import _ from 'lodash';
import React from 'react';
import { m } from 'framer-motion';

import { Button, Container, Typography } from '@mui/material';

import { useRouter } from 'src/routes/hooks';

import { useSelector } from 'src/redux/store';
import { useListPayeesQuery } from 'src/pages/admin/payees/api';
import { selectCurrentCompanyId } from 'src/redux/slice/selectors';
import {
  ForbiddenIllustration,
  PayeeOnboardingIllustration,
  CompanySelectionIllustration,
  CompanyOnboardingIllustration,
} from 'src/assets/illustrations';

import { SplashScreen } from 'src/components/loading-screen';
import { varBounce, MotionContainer } from 'src/components/animate';

import { useAuthContext } from '../hooks';

interface OnboardingGuardProps {
  children: React.ReactNode;
  sx?: SxProps<Theme>;
  needPayeeOnboarded?: boolean;
  needCompanyOnboarded?: boolean;
}

export const OnboardingGuard = ({
  children,
  sx,
  needPayeeOnboarded = false,
  needCompanyOnboarded = false,
}: OnboardingGuardProps) => {
  const { user, currentCompany } = useAuthContext();
  const isSuperAdmin = user?.user?.super_admin ?? false;

  const router = useRouter();

  const currentCompanyId = useSelector(selectCurrentCompanyId);

  const isCompanyOnboarded = !!currentCompany?.onboarded;

  const { data: payeesResponse, isLoading: isPayeesLoading } = useListPayeesQuery(
    { company_id: currentCompanyId },
    { skip: !currentCompanyId }
  );

  const haveOnboardedPayees = _.some(payeesResponse?.payees, 'onboarded');

  if (isPayeesLoading) {
    return <SplashScreen />;
  }

  if (isSuperAdmin) {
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

  if (_.toString(currentCompany?.id) === 'all-companies') {
    return (
      <Container
        component={MotionContainer}
        sx={[{ textAlign: 'center' }, ...(Array.isArray(sx) ? sx : [sx])]}
      >
        <m.div variants={varBounce('in')}>
          <Typography variant="h3" sx={{ mb: 2 }}>
            Unable to access the page
          </Typography>
        </m.div>
        <m.div variants={varBounce('in')}>
          <Typography sx={{ color: 'text.secondary' }}>
            Select a company from the left menu to access this page.
          </Typography>
        </m.div>
        <m.div variants={varBounce('in')}>
          <CompanySelectionIllustration sx={{ my: { xs: 5, sm: 10 } }} />
        </m.div>
        <m.div variants={varBounce('in')}>
          <Button variant="contained" onClick={() => router.back()} sx={{ mt: 3 }}>
            Go Back
          </Button>
        </m.div>
      </Container>
    );
  }

  if (needCompanyOnboarded && !isCompanyOnboarded) {
    return (
      <Container
        component={MotionContainer}
        sx={[{ textAlign: 'center' }, ...(Array.isArray(sx) ? sx : [sx])]}
      >
        <m.div variants={varBounce('in')}>
          <Typography variant="h3" sx={{ mb: 2 }}>
            Company not onboarded
          </Typography>
        </m.div>
        <m.div variants={varBounce('in')}>
          <Typography sx={{ color: 'text.secondary' }}>
            The selected company must complete onboarding to access this page.
          </Typography>
        </m.div>
        <m.div variants={varBounce('in')}>
          <CompanyOnboardingIllustration sx={{ my: { xs: 5, sm: 10 } }} />
        </m.div>
        <m.div variants={varBounce('in')}>
          <Button variant="contained" onClick={() => router.back()} sx={{ mt: 3 }}>
            Go Back
          </Button>
        </m.div>
      </Container>
    );
  }

  if (needPayeeOnboarded && !haveOnboardedPayees) {
    return (
      <Container
        component={MotionContainer}
        sx={[{ textAlign: 'center' }, ...(Array.isArray(sx) ? sx : [sx])]}
      >
        <m.div variants={varBounce('in')}>
          <Typography variant="h3" sx={{ mb: 2 }}>
            No onboarded payees
          </Typography>
        </m.div>
        <m.div variants={varBounce('in')}>
          <Typography sx={{ color: 'text.secondary' }}>
            At least one payee must be onboarded to access this page.
          </Typography>
        </m.div>
        <m.div variants={varBounce('in')}>
          <PayeeOnboardingIllustration sx={{ my: { xs: 5, sm: 10 } }} />
        </m.div>
        <m.div variants={varBounce('in')}>
          <Button variant="contained" onClick={() => router.back()} sx={{ mt: 3 }}>
            Go Back
          </Button>
        </m.div>
      </Container>
    );
  }

  return <>{children}</>;
};
