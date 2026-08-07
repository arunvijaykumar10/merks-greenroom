import _ from 'lodash';
import dayjs from 'dayjs';
import { useMemo } from 'react';

import { usePayeeData } from './usePayeeData';

export const usePersonalInfoData = (payeeId?: number) => {
  const isCreateMode = useMemo(() => !payeeId, [payeeId]);
  const { payee, isLoading } = usePayeeData(payeeId);

  const userProfile = useMemo(() => payee?.user_profile, [payee?.user_profile]);
  const address = useMemo(
    () => _.find(payee?.addresses, { address_type: 'primary' }),
    [payee?.addresses]
  );

  const payeeType = useMemo(() => payee?.payee_type, [payee?.payee_type]);
  const isEmployee = useMemo(() => payeeType === 'employee', [payeeType]);
  const dob = useMemo(() => userProfile?.dob, [userProfile?.dob]);
  const isChild = useMemo(() => dob && dayjs().diff(dob, 'year') < 18, [dob]);

  return {
    isCreateMode,
    isLoading,
    payee,
    userProfile,
    address,
    payeeType,
    isEmployee,
    isChild,
  };
};
