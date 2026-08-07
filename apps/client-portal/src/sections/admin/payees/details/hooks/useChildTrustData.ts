import dayjs from 'dayjs';
import { useMemo } from 'react';

import { usePayeeChildTrust } from './usePayeeChildTrust';

export const useChildTrustData = (payeeId?: number, formDob?: string | null) => {
  const isCreateMode = useMemo(() => !payeeId, [payeeId]);
  const { isLoading, payee, userProfile, childTrust } = usePayeeChildTrust(payeeId);

  const payeeType = useMemo(() => payee?.payee_type, [payee?.payee_type]);
  const isEmployee = useMemo(() => payeeType === 'employee', [payeeType]);
  const dob = useMemo(() => {
    if (isCreateMode && formDob) {
      return formDob;
    }
    return userProfile?.dob;
  }, [isCreateMode, formDob, userProfile?.dob]);
  const isChild = useMemo(
    () => dob && dayjs(dob).isValid() && dayjs().diff(dob, 'year') < 18,
    [dob]
  );

  return {
    isCreateMode,
    isLoading,
    childTrust,
    isChild,
    isEmployee,
  };
};
