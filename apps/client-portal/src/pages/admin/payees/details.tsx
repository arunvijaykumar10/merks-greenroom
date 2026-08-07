import { Helmet } from 'react-helmet-async';

import { CONFIG } from 'src/global-config';

import { PayeeDetailsTabView } from 'src/sections/admin/payees/details';

const metadata = { title: `Payee Details - ${CONFIG.appName}` };

export default function PayeeDetailsPage() {
  return (
    <>
      <Helmet>
        <title>{metadata.title}</title>
      </Helmet>
      <PayeeDetailsTabView />
    </>
  );
}
