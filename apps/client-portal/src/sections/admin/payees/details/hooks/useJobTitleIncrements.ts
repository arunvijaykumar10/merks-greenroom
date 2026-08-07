import type { UnionRule, JobTitleResponse, CompensationItem } from 'src/pages/common/types';

import _ from 'lodash';
import { useMemo } from 'react';

import { validateAmountInput } from 'src/utils/form-validations';

import { useGetUnionQuery } from 'src/pages/common/api';

import { useAuthContext } from 'src/auth/hooks/use-auth-context';

const useAgreementType = (jobTitleResponse?: JobTitleResponse) => {
  const { currentCompany } = useAuthContext();

  const unionAssociationId = useMemo(
    () => jobTitleResponse?.union_association_id || 0,
    [jobTitleResponse?.union_association_id]
  );

  const { data: unionResponse } = useGetUnionQuery(unionAssociationId, {
    skip: !unionAssociationId,
  });

  const unionName = useMemo(() => unionResponse?.name || '', [unionResponse?.name]);

  return useMemo(() => {
    const conf = _.find(
      currentCompany?.union_configs ?? [],
      (config) => config.union_name === unionName
    );
    return conf?.agreement_type;
  }, [currentCompany?.union_configs, unionName]);
};

const mapIncrements = (increments?: Record<string, CompensationItem>) => {
  if (!increments) return [];
  return _.map(increments, (value, key) => {
    const minAmount = Number.parseFloat(value.Amount || '0');

    return {
      id: key,
      label: _.startCase(key),
      minAmount: validateAmountInput(minAmount.toString()),
      frequency: value.Frequency,
      rule: value.Rule,
    };
  });
};

export const useJobTitleIncrements = (jobTitleResponse?: JobTitleResponse) => {
  const agreementType = useAgreementType(jobTitleResponse);

  return useMemo(() => {
    if (!jobTitleResponse) return [];

    const unionRule = _.find(jobTitleResponse.union_rules || [], {
      agreement_type: agreementType,
    }) as UnionRule | undefined;
    const weeklyIncrements = unionRule?.rule_data?.['Weekly Increments'];

    return mapIncrements(weeklyIncrements);
  }, [jobTitleResponse, agreementType]);
};

export const useAllJobTitleIncrements = (
  jobTitleResponse?: JobTitleResponse,
  earningCode?: string
) => {
  const agreementType = useAgreementType(jobTitleResponse);

  return useMemo(() => {
    if (!jobTitleResponse) return [];

    const unionRule = _.find(jobTitleResponse.union_rules || [], {
      agreement_type: agreementType,
    }) as UnionRule | undefined;
    const nonWeeklyCompensation = unionRule?.rule_data?.['Non-Weekly Compensation'];
    const weeklyIncrements = unionRule?.rule_data?.['Weekly Increments'];

    let allIncrements = { ...weeklyIncrements, ...nonWeeklyCompensation };

    if (earningCode === 'salary_rehearsal') {
      allIncrements = _.omitBy(
        allIncrements,
        (value, key) =>
          key === 'Understudy Performance Bump' ||
          value?.Rule?.toLowerCase().includes('per performance')
      );
    }

    return mapIncrements(allIncrements);
  }, [jobTitleResponse, earningCode, agreementType]);
};
