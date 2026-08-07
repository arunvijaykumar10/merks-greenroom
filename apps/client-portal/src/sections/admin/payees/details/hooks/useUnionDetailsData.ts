import { useMemo } from 'react';
import { useSelector } from 'react-redux';

import { selectCurrentCompany } from 'src/redux/slice/selectors';

import { usePayeeData } from './usePayeeData';

export const useUnionDetailsData = (payeeId: number) => {
  const currentCompany = useSelector(selectCurrentCompany);
  const { payeeData, isLoading, currentCompanyId } = usePayeeData(payeeId);

  const unionConfig = useMemo(
    () => payeeData?.data?.engagement?.union_config || [],
    [payeeData?.data?.engagement?.union_config]
  );

  const isNonUnionCompany = useMemo(
    () => currentCompany?.union_configs?.[0]?.union_type === 'non-union',
    [currentCompany]
  );

  return {
    isLoading,
    unionConfig,
    isNonUnionCompany,
    currentCompanyId,
    currentCompany,
  };
};
