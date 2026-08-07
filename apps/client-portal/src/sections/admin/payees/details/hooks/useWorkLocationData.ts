import { useMemo } from 'react';

import { usePayeeData } from './usePayeeData';

export const useWorkLocationData = (payeeId?: number) => {
  const isCreateMode = !payeeId;
  const { payeeData, isLoading } = usePayeeData(payeeId);

  const workLocation = useMemo(
    () => payeeData?.data?.payee?.work_location,
    [payeeData?.data?.payee?.work_location]
  );

  return {
    isCreateMode,
    isLoading,
    workLocation,
  };
};
