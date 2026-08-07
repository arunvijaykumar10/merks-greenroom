import { useMemo } from 'react';

import { usePayeeData } from './usePayeeData';

export const usePaymentMethodData = (payeeId?: number) => {
  const { payeeData, isLoading } = usePayeeData(payeeId);

  const paymentConfig = useMemo(
    () => payeeData?.data?.payee?.payment_config,
    [payeeData?.data?.payee?.payment_config]
  );

  return {
    isLoading,
    paymentConfig,
  };
};
