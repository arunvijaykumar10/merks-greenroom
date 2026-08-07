import { Helmet } from 'react-helmet-async';

import { CONFIG } from 'src/global-config';

import ReportsView from 'src/sections/admin/reports/ReportsView';

// ----------------------------------------------------------------------

const metadata = { title: `Company Reports - ${CONFIG.appName}` };

export default function ReportsPage() {
  return (
    <>
      <Helmet>
        <title>{metadata.title}</title>
      </Helmet>
      <ReportsView />
    </>
  );
}
