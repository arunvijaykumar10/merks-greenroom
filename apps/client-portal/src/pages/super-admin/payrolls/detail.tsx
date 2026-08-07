import { Helmet } from 'react-helmet-async';

import { CONFIG } from 'src/global-config';

import { SuperAdminPayrollDetailView } from 'src/sections/super-admin/payrolls/detail';

const metadata = { title: `Payroll Details - ${CONFIG.appName}` };

const SuperAdminPayrollDetail = () => (
  <>
    <Helmet>
      <title>{metadata.title}</title>
    </Helmet>

    <SuperAdminPayrollDetailView />
  </>
);

export default SuperAdminPayrollDetail;
