import dayjs from 'dayjs';
import { useMemo } from 'react';

import { usePayeeChildTrust } from './usePayeeChildTrust';

export const useChildTrustPaymentData = (payeeId?: number) => {
  const { currentCompanyId, isLoading, payee, userProfile, childTrust, payeeData } =
    usePayeeChildTrust(payeeId);

  const childTrustPaymentConfig = useMemo(
    () => payeeData?.data?.engagement?.child_trust_payment_config,
    [payeeData?.data?.engagement?.child_trust_payment_config]
  );

  const payeeType = useMemo(() => payee?.payee_type, [payee?.payee_type]);
  const isEmployee = useMemo(() => payeeType === 'employee', [payeeType]);
  const dob = useMemo(() => userProfile?.dob, [userProfile?.dob]);
  const isChild = useMemo(() => dob && dayjs().diff(dob, 'year') < 18, [dob]);

  return {
    currentCompanyId,
    isLoading,
    childTrust,
    childTrustPaymentConfig,
    isChild,
    isEmployee,
  };
};
