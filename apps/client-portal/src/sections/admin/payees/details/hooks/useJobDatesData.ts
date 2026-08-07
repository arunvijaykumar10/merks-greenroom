import { useMemo } from 'react';

import { usePayeeData } from './usePayeeData';

export const useJobDatesData = (payeeId?: number) => {
  const isCreateMode = useMemo(() => !payeeId, [payeeId]);
  const { payeeData, isLoading } = usePayeeData(payeeId);

  const payee = useMemo(() => payeeData?.data?.payee, [payeeData?.data?.payee]);

  return {
    isCreateMode,
    isLoading,
    payee,
  };
};
