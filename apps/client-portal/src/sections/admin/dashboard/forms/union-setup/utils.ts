import type { CompanyUnionConfig } from 'src/pages/common/companies/types';

import _ from 'lodash';

interface FieldValue {
  value?: string;
  label?: string;
}

interface UnionOption {
  id: number;
  code: string;
  value: string;
  label: string;
}

export const getFieldValue = (field: string | FieldValue | undefined): string =>
  typeof field === 'object' ? (field?.value ?? '') : (field ?? '');

export const getFieldLabel = (field: string | FieldValue | undefined): string =>
  typeof field === 'object' ? (field?.label ?? '') : (field ?? '');

export const getUnionConfigForCode = (
  unionCode: string,
  unionOptions: UnionOption[],
  unionConfigs?: CompanyUnionConfig[]
) => {
  const selectedUnion = _.find(unionOptions, { code: unionCode });
  const unionInConfig = _.find(unionConfigs, {
    union_name: selectedUnion?.value,
  });

  return {
    unionName: selectedUnion?.label || unionCode,
    unionId: selectedUnion?.id || 0,
    existingConfigId: unionInConfig?.id,
  };
};
