import _ from 'lodash';
import { useMemo } from 'react';

import { useAuthContext } from 'src/auth/hooks';

import { AdminDashboard } from './admin';
import { CompanyDashboard } from './company';
import { SuperAdminDashboard } from './super-admin';

export const DashboardView = () => {
  const { user, currentCompany } = useAuthContext();

  const isSuperAdmin = useMemo(() => user?.user?.super_admin ?? false, [user]);
  const isAllCompanies = useMemo(
    () => _.toString(currentCompany?.id) === 'all-companies',
    [currentCompany]
  );
  const isNewCompany = useMemo(
    () => _.toString(currentCompany?.id) === 'add-new-company',
    [currentCompany]
  );

  if (!user) {
    return null;
  }

  if (isSuperAdmin) {
    return <SuperAdminDashboard />;
  }

  if (isAllCompanies) {
    return <AdminDashboard />;
  }

  return <CompanyDashboard isNewCompany={isNewCompany} />;
};
