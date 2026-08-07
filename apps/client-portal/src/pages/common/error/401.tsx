import { Helmet } from 'react-helmet-async';

import { CONFIG } from 'src/global-config';

import { View401 } from 'src/sections/common/error';

// ----------------------------------------------------------------------

const metadata = { title: `401 - Unauthorized! | Error - ${CONFIG.appName}` };

export default function Page() {
  return (
    <>
      <Helmet>
        <title> {metadata.title}</title>
      </Helmet>

      <View401 />
    </>
  );
}
