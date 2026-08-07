import { Helmet } from 'react-helmet-async';

import { CONFIG } from 'src/global-config';

import { AllCompaniesView } from 'src/sections/admin/all-companies/AllCompaniesView';

// ----------------------------------------------------------------------

const metadata = { title: `All Companies - ${CONFIG.appName}` };

export default function DashboardPage() {
  return (
    <>
      <Helmet>
        <title>{metadata.title}</title>
      </Helmet>
      <AllCompaniesView />
    </>
  );
}
