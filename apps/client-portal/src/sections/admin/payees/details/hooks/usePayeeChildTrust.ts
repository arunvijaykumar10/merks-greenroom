import { useMemo } from 'react';

import { usePayeeData } from './usePayeeData';

export const usePayeeChildTrust = (payeeId?: number) => {
  const { currentCompanyId, payeeData, payee, engagement, isLoading } = usePayeeData(payeeId);

  const userProfile = useMemo(() => payee?.user_profile, [payee?.user_profile]);
  const childTrust = useMemo(() => engagement?.child_trust, [engagement?.child_trust]);

  return { currentCompanyId, payeeData, isLoading, payee, userProfile, childTrust };
};
