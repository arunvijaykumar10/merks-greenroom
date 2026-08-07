import { useMemo } from 'react';

import { paths } from 'src/routes/paths';
import { usePathname } from 'src/routes/hooks';

export const usePayrollBreadcrumbs = () => {
  const pathname = usePathname();

  const isPayrollRoute = pathname.includes('/payroll') && pathname.includes('run_payroll');

  const breadcrumbs = useMemo(() => {
    if (!isPayrollRoute) return null;

    return [{ name: 'Dashboard', href: paths.app.dashboard }, { name: 'Run Payroll' }];
  }, [isPayrollRoute]);

  return { breadcrumbs, isPayrollRoute };
};
