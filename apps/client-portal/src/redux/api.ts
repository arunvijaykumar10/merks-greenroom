import users_api from 'src/pages/users/api';
import common_api from 'src/pages/common/api';
import auth_api from 'src/pages/common/auth/api';
import taxes_api from 'src/pages/admin/taxes/api';
import payees_api from 'src/pages/admin/payees/api';
import payroll_api from 'src/pages/admin/payroll/api';
import reports_api from 'src/pages/admin/reports/api';
import companies_api from 'src/pages/common/companies/api';
import review_api from 'src/pages/super-admin/companies/api';
import notifications_api from 'src/pages/common/notifications/api';

const api = {
  auth_api,
  companies_api,
  review_api,
  common_api,
  users_api,
  taxes_api,
  notifications_api,
  payees_api,
  payroll_api,
  reports_api,
};

export default api;
