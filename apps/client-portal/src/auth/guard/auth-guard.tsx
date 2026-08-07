import { useState, useEffect } from 'react';

import { paths } from 'src/routes/paths';
import { useRouter, usePathname } from 'src/routes/hooks';

import { SplashScreen } from 'src/components/loading-screen';

import { View401, View403, View500 } from 'src/sections/common/error';

import { useAuthContext } from '../hooks';

// ----------------------------------------------------------------------

type AuthGuardProps = Readonly<{
  children: React.ReactNode;
}>;

export function AuthGuard({ children }: AuthGuardProps) {
  const router = useRouter();

  const { authenticated, loading, errorCode, user } = useAuthContext();
  const currentPath = usePathname();

  const [isChecking, setIsChecking] = useState<boolean>(true);

  useEffect(() => {
    const checkPermissions = async (): Promise<void> => {
      if (loading) {
        return;
      }

      if (!authenticated) {
        const signInPath = paths.auth.signIn;
        router.replace(signInPath);
        return;
      }

      if (authenticated && user) {
        if (currentPath === '/') {
          router.replace(paths.app.dashboard);
          return;
        }
      }

      setIsChecking(false);
    };

    checkPermissions();
  }, [authenticated, loading, router, user, currentPath]);

  if (isChecking || loading) {
    return <SplashScreen />;
  }

  if (errorCode) {
    if (errorCode === 401) {
      return <View401 />;
    } else if (errorCode === 500) {
      return <View500 />;
    } else {
      return <View403 />;
    }
  }

  if (!authenticated || !user) return null;

  return <>{children}</>;
}
