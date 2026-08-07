import type { JobTitleResponse } from 'src/pages/common/types';

import _ from 'lodash';
import { useMemo } from 'react';

import { useAuthContext } from 'src/auth/hooks/use-auth-context';

export const useApplicableMinimumWeeklyRateForJobTitle = (
  jobTitleResponse?: JobTitleResponse
): string | null => {
  const { currentCompany } = useAuthContext();

  const unionAssociationId = useMemo(
    () => jobTitleResponse?.union_association_id || 0,
    [jobTitleResponse?.union_association_id]
  );

  return useMemo(() => {
    const conf = _.find(
      currentCompany?.union_configs ?? [],
      (config) => config.union_association_id === unionAssociationId
    );

    if (!conf || !jobTitleResponse) return null;

    const rule = jobTitleResponse.union_rules?.find(
      (r) => r.agreement_type === conf.agreement_type
    );
    const ruleData = rule?.rule_data;
    if (!ruleData) return null;

    const min = ruleData['Weekly Minimum' as keyof typeof ruleData];
    const minValue = _.toNumber(min);
    if (!min || _.isNaN(minValue)) return null;

    return String(minValue);
  }, [currentCompany?.union_configs, jobTitleResponse, unionAssociationId]);
};
