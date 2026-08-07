import { Helmet } from 'react-helmet-async';

import { CONFIG } from 'src/global-config';

import UsersListView from 'src/sections/super-admin/users/UsersListView';

// ----------------------------------------------------------------------

const metadata = { title: `Users - ${CONFIG.appName}` };

export default function UsersPage() {
  return (
    <>
      <Helmet>
        <title>{metadata.title}</title>
      </Helmet>
      <UsersListView />
    </>
  );
}
