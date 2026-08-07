import { Helmet } from 'react-helmet-async';

import { CONFIG } from 'src/global-config';

import { SuperAdminPayrollView } from 'src/sections/super-admin/payrolls';

const metadata = { title: `Payrolls - ${CONFIG.appName}` };

const SuperAdminPayrolls = () => (
  <>
    <Helmet>
      <title>{metadata.title}</title>
    </Helmet>

    <SuperAdminPayrollView />
  </>
);

export default SuperAdminPayrolls;
