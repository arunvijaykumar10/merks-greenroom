import { Helmet } from 'react-helmet-async';

import { CONFIG } from 'src/global-config';

import PayrollView from 'src/sections/admin/payroll';

// ----------------------------------------------------------------------

const metadata = { title: `Payroll - ${CONFIG.appName}` };

export default function PayrollPage() {
  return (
    <>
      <Helmet>
        <title>{metadata.title}</title>
      </Helmet>
      <PayrollView />
    </>
  );
}
