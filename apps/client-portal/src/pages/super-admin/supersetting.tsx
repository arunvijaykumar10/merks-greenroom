import { Helmet } from 'react-helmet-async';

import { CONFIG } from 'src/global-config';

import { SupersettingView } from 'src/sections/super-admin/supersetting/view/SuperSettings';

// ----------------------------------------------------------------------

const metadata = { title: `SuperAdmin Setting - ${CONFIG.appName}` };

export default function SupersettingPage() {
  return (
    <>
      <Helmet>
        <title> {metadata.title}</title>
      </Helmet>

      <SupersettingView />
    </>
  );
}
