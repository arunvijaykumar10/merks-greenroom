import { Helmet } from 'react-helmet-async';

import { PayeeDetailsTabView } from 'src/sections/admin/payees/details';

export default function PayeeCreatePage() {
  return (
    <>
      <Helmet>
        <title>Create Payee</title>
      </Helmet>

      <PayeeDetailsTabView />
    </>
  );
}
