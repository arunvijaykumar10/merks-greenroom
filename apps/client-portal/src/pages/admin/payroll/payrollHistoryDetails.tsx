import { Helmet } from 'react-helmet-async';

import { PayrollHistoryDetailsView } from 'src/sections/admin/payroll/payroll-history-details';

export default function PayrollHistoryDetailsPage() {
  return (
    <>
      <Helmet>
        <title>Payroll History Details</title>
      </Helmet>
      <PayrollHistoryDetailsView />
    </>
  );
}
