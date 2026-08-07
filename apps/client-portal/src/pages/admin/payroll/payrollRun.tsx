import { Helmet } from 'react-helmet-async';

import { CONFIG } from 'src/global-config';

import { RunPayrollPageView } from 'src/sections/admin/payroll/run-payroll';

// ----------------------------------------------------------------------

const metadata = { title: `Run Payroll - ${CONFIG.appName}` };

export default function PayrollPage() {
  return (
    <>
      <Helmet>
        <title>{metadata.title}</title>
      </Helmet>
      <RunPayrollPageView />
    </>
  );
}
