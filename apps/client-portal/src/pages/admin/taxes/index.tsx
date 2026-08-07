import { Helmet } from 'react-helmet-async';

import { CONFIG } from 'src/global-config';

import TaxesView from 'src/sections/taxes/TaxesView';

// ----------------------------------------------------------------------

const metadata = { title: `Payroll - ${CONFIG.appName}` };

export default function TaxesPage() {
  return (
    <>
      <Helmet>
        <title>{metadata.title}</title>
      </Helmet>
      <div>
        <TaxesView />
      </div>
    </>
  );
}
