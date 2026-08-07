import { usePathname } from 'src/routes/hooks';

import { View403 } from 'src/sections/common/error';

import { useAuthContext } from '../hooks';

type CompanySuspensionGuardProps = {
  children: React.ReactNode;
};

export function CompanySuspensionGuard({ children }: Readonly<CompanySuspensionGuardProps>) {
  const { currentCompany } = useAuthContext();
  const pathname = usePathname();

  if (currentCompany?.suspended && !pathname.includes('/settings')) {
    return <View403 showHomeButton={false} />;
  }

  return <>{children}</>;
}
