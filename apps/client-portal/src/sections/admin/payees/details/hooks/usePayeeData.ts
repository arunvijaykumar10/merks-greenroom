import { useMemo } from 'react';
import { useSelector } from 'react-redux';

import { useGetPayeeQuery } from 'src/pages/admin/payees/api';
import { selectCurrentCompanyId } from 'src/redux/slice/selectors';

export const usePayeeData = (payeeId?: number) => {
  const currentCompanyId = useSelector(selectCurrentCompanyId);

  const { data: payeeData, isLoading } = useGetPayeeQuery(
    { company_id: currentCompanyId || 0, payee_id: payeeId || 0 },
    { skip: !currentCompanyId || !payeeId }
  );

  const payee = useMemo(() => payeeData?.data?.payee, [payeeData?.data?.payee]);
  const engagement = useMemo(() => payeeData?.data?.engagement, [payeeData?.data?.engagement]);

  return { currentCompanyId, payeeData, payee, engagement, isLoading };
};
