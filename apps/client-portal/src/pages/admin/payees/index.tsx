import { Helmet } from 'react-helmet-async';

import { CONFIG } from 'src/global-config';

import PayeesView from 'src/sections/admin/payees/list/PayeesListView';

// ----------------------------------------------------------------------

const metadata = { title: `Payees - ${CONFIG.appName}` };

export default function DashboardPage() {
  return (
    <>
      <Helmet>
        <title>{metadata.title}</title>
      </Helmet>
      <PayeesView />
    </>
  );
}
