import type { RouteObject } from 'react-router';

import { Outlet } from 'react-router';
import { lazy, Suspense } from 'react';

import DashboardLayout from 'src/layouts/dashboard/layout';

import { SplashScreen } from 'src/components/loading-screen';

import NotImplementedPage from 'src/sections/common/not-implement/NotImplementedPage';

import { AuthGuard } from 'src/auth/guard';
import { RoleAccessGuard } from 'src/auth/guard/RoleAccessGuard';
import { OnboardingGuard } from 'src/auth/guard/OnboardingGuard';
import { CompanySuspensionGuard } from 'src/auth/guard/CompanySuspensionGuard';

import { usePathname } from '../hooks';

// ----------------------------------------------------------------------
// COMMON_PAGES
const IndexPage = lazy(() => import('src/pages'));
// SUPER_ADMIN
const CompaniesListPage = lazy(() => import('src/pages/super-admin/companies/list'));
const CompaniesDetailsPage = lazy(() => import('src/pages/super-admin/companies/details'));
const UsersPage = lazy(() => import('src/pages/users'));
const SuperAdminPayrollPage = lazy(() => import('src/pages/super-admin/payrolls'));
const SuperAdminPayrollDetailPage = lazy(() => import('src/pages/super-admin/payrolls/detail'));

// COMPANY
const PayeesPage = lazy(() => import('src/pages/admin/payees'));
const TaxesPage = lazy(() => import('src/pages/admin/taxes'));
const PayeeDetailsPage = lazy(() => import('src/pages/admin/payees/details'));
const PayeesCreatePage = lazy(() => import('src/pages/admin/payees/create'));
const PayrollPage = lazy(() => import('src/pages/admin/payroll'));
const RunPayrollPage = lazy(() => import('src/pages/admin/payroll/payrollRun'));
const PayrollHistoryDetailsPage = lazy(
  () => import('src/pages/admin/payroll/payrollHistoryDetails')
);
const ReportsPage = lazy(() => import('src/pages/admin/reports'));
const SettingsPage = lazy(() => import('src/pages/settings'));
// ----------------------------------------------------------------------
function SuspenseOutlet() {
  const pathname = usePathname();
  return (
    <Suspense key={pathname} fallback={<SplashScreen />}>
      <Outlet />
    </Suspense>
  );
}
const dashboardLayout = () => (
  <DashboardLayout>
    <SuspenseOutlet />
  </DashboardLayout>
);
const dashboardRoutes: RouteObject[] = [
  {
    path: '/',
    element: <AuthGuard>{dashboardLayout()}</AuthGuard>,
    children: [
      {
        index: true,
        element: (
          <CompanySuspensionGuard>
            <IndexPage />
          </CompanySuspensionGuard>
        ),
      },
      {
        path: 'dashboard',
        element: (
          <CompanySuspensionGuard>
            <IndexPage />
          </CompanySuspensionGuard>
        ),
      },
      // Super Admin routes
      {
        path: 'companies',
        children: [
          {
            index: true,
            element: (
              <RoleAccessGuard role="super_admin">
                <CompaniesListPage />
              </RoleAccessGuard>
            ),
          },
          {
            path: ':id',
            element: (
              <RoleAccessGuard role="super_admin">
                <CompaniesDetailsPage />
              </RoleAccessGuard>
            ),
          },
        ],
      },
      {
        path: 'payrolls',
        children: [
          {
            index: true,
            element: (
              <RoleAccessGuard role="super_admin">
                <SuperAdminPayrollPage />
              </RoleAccessGuard>
            ),
          },
          {
            path: ':id',
            element: (
              <RoleAccessGuard role="super_admin">
                <SuperAdminPayrollDetailPage />
              </RoleAccessGuard>
            ),
          },
        ],
      },
      {
        path: 'users',
        element: (
          <RoleAccessGuard role="super_admin">
            <UsersPage />
          </RoleAccessGuard>
        ),
      },

      {
        path: 'all-people',
        element: (
          <RoleAccessGuard role="admin">
            <NotImplementedPage />
          </RoleAccessGuard>
        ),
      },
      {
        path: 'tax-documents',
        element: (
          <RoleAccessGuard role="admin">
            <NotImplementedPage />
          </RoleAccessGuard>
        ),
      },
      {
        path: 'admin-reports',
        element: (
          <RoleAccessGuard role="admin">
            <NotImplementedPage />
          </RoleAccessGuard>
        ),
      },
      // Company routes
      {
        path: 'payees',
        children: [
          {
            index: true,
            element: (
              <RoleAccessGuard role="admin">
                <CompanySuspensionGuard>
                  <PayeesPage />
                </CompanySuspensionGuard>
              </RoleAccessGuard>
            ),
          },
          {
            path: ':id',
            element: (
              <RoleAccessGuard role="admin">
                <CompanySuspensionGuard>
                  <PayeeDetailsPage />
                </CompanySuspensionGuard>
              </RoleAccessGuard>
            ),
          },
          {
            path: 'create',
            element: (
              <RoleAccessGuard role="admin">
                <CompanySuspensionGuard>
                  <PayeesCreatePage />
                </CompanySuspensionGuard>
              </RoleAccessGuard>
            ),
          },
        ],
      },
      {
        path: 'payroll',
        children: [
          {
            index: true,
            element: (
              <RoleAccessGuard role="admin">
                <CompanySuspensionGuard>
                  <OnboardingGuard needCompanyOnboarded>
                    <PayrollPage />
                  </OnboardingGuard>
                </CompanySuspensionGuard>
              </RoleAccessGuard>
            ),
          },
          {
            path: 'run_payroll',
            element: (
              <RoleAccessGuard role="admin">
                <CompanySuspensionGuard>
                  <OnboardingGuard needCompanyOnboarded>
                    <RunPayrollPage />
                  </OnboardingGuard>
                </CompanySuspensionGuard>
              </RoleAccessGuard>
            ),
          },
          {
            path: 'history/:id',
            element: (
              <RoleAccessGuard role="admin">
                <CompanySuspensionGuard>
                  <OnboardingGuard needCompanyOnboarded>
                    <PayrollHistoryDetailsPage />
                  </OnboardingGuard>
                </CompanySuspensionGuard>
              </RoleAccessGuard>
            ),
          },
        ],
      },
      {
        path: 'taxes',
        element: (
          <RoleAccessGuard role="admin">
            <CompanySuspensionGuard>
              <OnboardingGuard needCompanyOnboarded>
                <TaxesPage />
              </OnboardingGuard>
            </CompanySuspensionGuard>
          </RoleAccessGuard>
        ),
      },
      {
        path: 'reports',
        element: (
          <RoleAccessGuard role="admin">
            <OnboardingGuard needCompanyOnboarded>
              <ReportsPage />
            </OnboardingGuard>
          </RoleAccessGuard>
        ),
      },
      {
        path: 'settings',
        element: (
          <CompanySuspensionGuard>
            <SettingsPage />
          </CompanySuspensionGuard>
        ),
      },
    ],
  },
];
export { dashboardRoutes };
