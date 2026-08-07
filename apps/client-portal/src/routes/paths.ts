const ROOTS = {
  AUTH: '/auth',
};

// ----------------------------------------------------------------------

export const paths = {
  page403: '/error/403',
  page404: '/error/404',
  page500: '/error/500',
  page401: '/error/401',
  // AUTH
  auth: {
    signIn: `${ROOTS.AUTH}/sign-in`,
    verify: `${ROOTS.AUTH}/verify`,
    signUp: `${ROOTS.AUTH}/sign-up`,
    updatePassword: `${ROOTS.AUTH}/update-password`,
    resetPassword: `${ROOTS.AUTH}/reset-password`,
  },
  // DASHBOARD

  app: {
    dashboard: '/dashboard',
    root: '/dashboard',
  },
  company: {
    payees: '/payees',
    payroll: '/payroll',
    payrollHistory: (id: string) => `/payroll/history/${id}`,
    taxes: '/taxes',
    settings: '/settings',
    reports: '/reports',
  },
  superAdmin: {
    companies: '/companies',
    users: '/users',
    payrolls: '/payrolls',
    supersetting: '/settings',
  },
  admin: {
    allPeople: '/all-people',
    taxDocuments: '/tax-documents',
    reports: '/admin-reports',
  },
};
