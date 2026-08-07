import { Helmet } from 'react-helmet-async';

import { CONFIG } from 'src/global-config';

import SettingsPage from 'src/sections/settings/SettingsPage';
import { SupersettingView } from 'src/sections/super-admin/supersetting/view/SuperSettings';

import { useAuthContext } from 'src/auth/hooks';

const metadata = { title: `Settings - ${CONFIG.appName}` };

export default function Page() {
  const { user } = useAuthContext();
  const isSuperAdmin = user?.user?.super_admin ?? false;

  if (!isSuperAdmin) {
    return (
      <>
        <Helmet>
          <title>{metadata.title}</title>
        </Helmet>
        <SettingsPage />
      </>
    );
  }

  return (
    <>
      <Helmet>
        <title>{`Settings - ${CONFIG.appName}`}</title>
      </Helmet>
      <SupersettingView />
    </>
  );
}
