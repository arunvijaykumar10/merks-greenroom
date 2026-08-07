import type { JobTitleResponse, CompensationItem } from 'src/pages/common/types';

import _ from 'lodash';
import { useMemo } from 'react';

import { useGetUnionQuery } from 'src/pages/common/api';

import { useAuthContext } from 'src/auth/hooks/use-auth-context';

interface JobTitleBenefitsResult {
  has401k: boolean;
  k401MinPercentage: number | null;
}

export const useGetJobTitleBenefits = (
  jobTitle: JobTitleResponse | null
): JobTitleBenefitsResult => {
  const { currentCompany } = useAuthContext();

  const unionAssociationId = useMemo(
    () => jobTitle?.union_association_id || 0,
    [jobTitle?.union_association_id]
  );

  const { data: unionResponse } = useGetUnionQuery(unionAssociationId, {
    skip: !unionAssociationId,
  });

  const unionName = useMemo(() => unionResponse?.name || '', [unionResponse?.name]);

  const unionConfig = useMemo(
    () => _.find(currentCompany?.union_configs ?? [], (config) => config.union_name === unionName),
    [currentCompany?.union_configs, unionName]
  );

  const agreementType = useMemo(() => unionConfig?.agreement_type || '', [unionConfig]);

  return useMemo(() => {
    const rule = jobTitle?.union_rules?.find((r) => r.agreement_type === agreementType);
    const deductions = rule?.rule_data?.Deductions as Record<string, CompensationItem> | undefined;

    if (!deductions) return { has401k: false, k401MinPercentage: null };

    const has401k = '401K' in deductions;
    let k401MinPercentage: number | null = null;

    if (has401k && deductions['401K']?.Rule) {
      const regex = /(\d+(?:\.\d+)?)%/;
      const match = regex.exec(deductions['401K'].Rule);
      if (match) {
        k401MinPercentage = Number.parseFloat(match[1]);
      }
    }

    return { has401k, k401MinPercentage };
  }, [jobTitle, agreementType]);
};
