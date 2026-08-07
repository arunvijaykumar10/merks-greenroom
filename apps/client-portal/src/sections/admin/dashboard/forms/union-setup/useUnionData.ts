import { useMemo } from 'react';

import { useListUnionsQuery } from 'src/pages/common/api';

import { getAgreementOptions, transformUnionOptions } from '../../utils';

export const useUnionData = () => {
  const { data: unionsData } = useListUnionsQuery();

  const unionOptions = useMemo(() => transformUnionOptions(unionsData?.unions), [unionsData]);

  const getAgreementOptionsForUnion = (unionName: string) =>
    getAgreementOptions(unionOptions, unionName);

  return {
    unionOptions,
    getAgreementOptions: getAgreementOptionsForUnion,
    isLoading: !unionsData,
  };
};
