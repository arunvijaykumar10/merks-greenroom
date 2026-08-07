import _ from 'lodash';
import { useMemo } from 'react';

import { useListUnionsQuery } from 'src/pages/common/api';

import { useAuthContext } from 'src/auth/hooks';

import { UNION_OPTIONS } from '../../utils';

import type { UnionSetupSchema } from './validation';

export const useUnionSetupDefaultValues = (): UnionSetupSchema => {
  const { currentCompany } = useAuthContext();
  const { data: unionsData } = useListUnionsQuery();

  const unions = useMemo(() => unionsData?.unions || [], [unionsData?.unions]);
  const unionConfigs = useMemo(
    () => currentCompany?.union_configs || [],
    [currentCompany?.union_configs]
  );
  const firstUnionConfig = useMemo(() => unionConfigs[0], [unionConfigs]);

  const unionStatus = useMemo(
    () =>
      (_.find(UNION_OPTIONS, { value: firstUnionConfig?.union_type }) || UNION_OPTIONS[0]) as {
        label: 'Union' | 'Non-Union';
        value: 'union' | 'non-union';
      },
    [firstUnionConfig?.union_type]
  );

  const unionsConfig = useMemo(
    () =>
      _.reduce(
        unionConfigs,
        (acc, config) => {
          const unionData = _.find(unions, { name: config.union_name });
          const unionCode = unionData?.code || config.union_name;
          if (!unionCode) return acc;

          return {
            ...acc,
            [unionCode]: {
              agreementType: config.agreement_type,
              agreementTypeConfiguration: {
                employerId: config.agreement_type_configuration?.employer_id || '',
                productionTitle: config.agreement_type_configuration?.production_title || '',
                businessRep: config.agreement_type_configuration?.business_representative || '',
              },
              agreementmentTypeLevel: config.agreement_type_level || '',
            },
          };
        },
        {}
      ),
    [unionConfigs, unions]
  );

  return useMemo(
    () => ({
      unionStatus,
      unions: unionsConfig,
    }),
    [unionStatus, unionsConfig]
  );
};
