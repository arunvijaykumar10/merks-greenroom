import type { Union } from 'src/pages/common/types';

import { map } from 'lodash';

// Union options transformer
export const transformUnionOptions = (unions?: Union[]) => {
  if (!unions) return [];
  return map(unions, (unionInfo: Union) => ({
    label: unionInfo.name,
    value: unionInfo.name,
    code: unionInfo.code,
    id: unionInfo.id,
    availableAgreementTypes: unionInfo.available_agreement_types,
  }));
};

// Agreement options getter
export const getAgreementOptions = (
  unionOptions: Array<{
    value: string;
    availableAgreementTypes?: string[];
  }>,
  unionName: string
) => {
  const selectedUnion = unionOptions.find((option) => option.value === unionName);
  if (!selectedUnion?.availableAgreementTypes) return [];
  return map(selectedUnion.availableAgreementTypes, (type: string) => ({
    label: type,
    value: type,
  }));
};
