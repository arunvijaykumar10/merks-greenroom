import type { BusinessProfileType } from 'src/pages/common/types';
import type { AddressInfo } from 'src/pages/common/companies/types';

import _ from 'lodash';
import { useMemo } from 'react';

import { usePayeeData } from './usePayeeData';

export const useBusinessInfoData = (payeeId?: number) => {
  const isCreateMode = useMemo(() => !payeeId, [payeeId]);
  const { payee, isLoading } = usePayeeData(payeeId);

  const businessProfile = useMemo(
    (): BusinessProfileType | undefined => payee?.business_profile,
    [payee?.business_profile]
  );
  const businessAddress = useMemo(
    (): AddressInfo | undefined => _.find(payee?.addresses, { address_type: 'primary' }),
    [payee?.addresses]
  );

  return {
    isCreateMode,
    isLoading,
    payee,
    businessProfile,
    businessAddress,
  };
};
