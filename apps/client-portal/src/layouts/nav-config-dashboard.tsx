import type { NavSectionProps } from 'src/components/nav-section';

import _ from 'lodash';
import { useMemo } from 'react';

import { paths } from 'src/routes/paths';

import useNotificationCable from 'src/hooks/useNotificationCable';

import { CONFIG } from 'src/global-config';
import { useSelector } from 'src/redux/store';
import { useListPayeesQuery } from 'src/pages/admin/payees/api';
import { selectCurrentCompanyId } from 'src/redux/slice/selectors';
import { useListPayrollRunsQuery, useListAllPayrollsQuery } from 'src/pages/admin/payroll/api';
import { useListCompaniesQuery, useGetReviewStatusQuery } from 'src/pages/common/companies/api';

import { SvgColor } from 'src/components/svg-color';

import { useAuthContext } from 'src/auth/hooks';

// ----------------------------------------------------------------------

const icon = (name: string) => (
  <SvgColor src={`${CONFIG.assetsDir}/assets/icons/navbar/${name}.svg`} />
);

const ICONS = {
  job: icon('ic-job'),
  blog: icon('ic-blog'),
  chat: icon('ic-chat'),
  mail: icon('ic-mail'),
  user: icon('ic-user'),
  file: icon('ic-file'),
  lock: icon('ic-lock'),
  tour: icon('ic-tour'),
  order: icon('ic-order'),
  label: icon('ic-label'),
  blank: icon('ic-blank'),
  kanban: icon('ic-kanban'),
  folder: icon('ic-folder'),
  course: icon('ic-course'),
  banking: icon('ic-banking'),
  booking: icon('ic-booking'),
  invoice: icon('ic-invoice'),
  product: icon('ic-product'),
  calendar: icon('ic-calendar'),
  disabled: icon('ic-disabled'),
  external: icon('ic-external'),
  menuItem: icon('ic-menu-item'),
  ecommerce: icon('ic-ecommerce'),
  analytics: icon('ic-analytics'),
  dashboard: icon('ic-dashboard'),
  parameter: icon('ic-parameter'),
};

// ----------------------------------------------------------------------

export const useNavData = (): NavSectionProps['data'] => {
  const { user, currentCompany } = useAuthContext();

  const isSuperAdmin = user?.user?.super_admin ?? false;
  const currentCompanyId = useSelector(selectCurrentCompanyId);

  const isOnboarded = useMemo(() => !!currentCompany?.onboarded, [currentCompany]);

  const { data: payeesResponse } = useListPayeesQuery(
    { company_id: currentCompanyId },
    { skip: !currentCompanyId }
  );

  const { data: reviewData } = useGetReviewStatusQuery(currentCompanyId, {
    skip: !currentCompanyId || _.isString(currentCompanyId),
  });

  const hasOnboardedEmpOrLoanout = useMemo(() => {
    if (!payeesResponse?.payees) return false;
    return payeesResponse.payees.some(
      (payee) =>
        payee.onboarded && (payee.payee_type === 'employee' || payee.payee_type === 'loanout')
    );
  }, [payeesResponse]);

  const havePayees = useMemo(() => (payeesResponse?.payees?.length || 0) > 0, [payeesResponse]);

  const isNotDraft = useMemo(
    () => reviewData?.data?.review_status?.status !== 'draft',
    [reviewData]
  );

  const { data: payrollRunsData } = useListPayrollRunsQuery(
    { companyId: currentCompanyId },
    { skip: !currentCompanyId }
  );

  // Badge data for super admin
  const { data: allCompaniesData, refetch: fetchCompanies } = useListCompaniesQuery(
    {},
    { skip: !isSuperAdmin }
  );

  const { data: allPayrollsData } = useListAllPayrollsQuery({}, { skip: !isSuperAdmin });

  const allCompanies = useMemo(() => allCompaniesData?.companies, [allCompaniesData]);

  const companiesBadge = useMemo(() => {
    if (!allCompanies) return undefined;
    const submittedCount = _.filter(allCompanies, (com) => com?.review_status === 'submitted');
    return _.size(submittedCount).toString();
  }, [allCompanies]);

  const payrollsBadge = useMemo(
    () => _.toString(allPayrollsData?.pagination?.tab_counts?.pending || 0),

    [allPayrollsData]
  );

  const userId = user?.user.id;

  useNotificationCable(userId, () => {
    fetchCompanies();
  });
  const existingPayrollRun = payrollRunsData?.find(
    (run: { id: number; status: string }) => run?.status === 'draft'
  );

  const payrollPath = existingPayrollRun
    ? `${paths.company.payroll}/run_payroll?id=${existingPayrollRun.id}`
    : paths.company.payroll;

  const isCompanyActive = !_.get(currentCompany, 'suspended', false);

  const getPayrollTooltip = () => {
    if (isOnboarded && hasOnboardedEmpOrLoanout) return undefined;
    if (isOnboarded) return 'You have no eligible payees to run payroll';
    return 'Company not onboarded';
  };

  const companyItems = [
    { title: 'Switch Company', path: '#', info: 'switcher' },
    {
      title: 'Dashboard',
      path: paths.app.dashboard,
      icon: ICONS.dashboard,
      disabled: !isCompanyActive,
    },
    {
      title: 'Payees',
      path: paths.company.payees,
      icon: ICONS.user,
      disabled:
        !isCompanyActive ||
        (!(isNotDraft && havePayees) && !isOnboarded) ||
        !_.isNumber(currentCompany?.id),
    },
    {
      title: 'Run Payroll',
      path: payrollPath,
      icon: ICONS.ecommerce,
      disabled: !isCompanyActive || !isOnboarded || !hasOnboardedEmpOrLoanout,
      tooltip: getPayrollTooltip(),
    },
    {
      title: 'Taxes',
      path: paths.company.taxes,
      icon: ICONS.parameter,
      disabled: !isCompanyActive || !isOnboarded,
    },
    {
      title: 'Reports',
      path: paths.company.reports,
      icon: ICONS.analytics,
      disabled: !isOnboarded,
    },
    {
      title: 'Settings',
      path: paths.company.settings,
      icon: ICONS.external,
      disabled: !isOnboarded,
    },
  ];

  const adminItems = [
    { title: 'Switch Company', path: '#', info: 'switcher' },
    { title: 'Dashboard', path: paths.app.dashboard, icon: ICONS.dashboard },
    { title: 'All People', path: paths.admin.allPeople, icon: ICONS.user },
    { title: 'Tax Documents', path: paths.admin.taxDocuments, icon: ICONS.parameter },
    { title: 'Reports', path: paths.admin.reports, icon: ICONS.analytics },
  ];

  const superAdminItems = [
    { title: 'Dashboard', path: paths.app.dashboard, icon: ICONS.dashboard },
    {
      title: 'Companies',
      path: paths.superAdmin.companies,
      icon: ICONS.job,
      badge: companiesBadge === '0' ? undefined : companiesBadge,
    },
    { title: 'Users', path: paths.superAdmin.users, icon: ICONS.user },
    {
      title: 'Payrolls',
      path: paths.superAdmin.payrolls,
      icon: ICONS.ecommerce,
      badge: payrollsBadge === '0' ? undefined : payrollsBadge,
    },
    { title: 'Settings', path: paths.superAdmin.supersetting, icon: ICONS.external },
  ];

  let items;
  if (isSuperAdmin) {
    items = superAdminItems;
  } else if (_.toString(currentCompany?.id) === 'all-companies') {
    items = adminItems;
  } else if (
    _.toString(currentCompany?.id) === 'add-new-company' ||
    _.isNumber(currentCompany?.id)
  ) {
    items = companyItems;
  } else {
    items = adminItems;
  }

  return [
    {
      items,
    },
  ];
};
