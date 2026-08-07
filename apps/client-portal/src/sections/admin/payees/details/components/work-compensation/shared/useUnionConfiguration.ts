import { useMemo, useState, useEffect } from 'react';

import { useJobTitleData } from 'src/sections/admin/payees/details/hooks/useJobTitleData';
import { useJobTitleIncrements } from 'src/sections/admin/payees/details/hooks/useJobTitleIncrements';
import { getPreviousAndCurrentUnionConfigs } from 'src/sections/admin/payees/utils/getPreviousAndCurrentUnionConfigs';
import { useApplicableMinimumWeeklyRateForJobTitle } from 'src/sections/admin/payees/details/hooks/useApplicableMinimumWeeklyRateForJobTitle';

import { useAuthContext } from 'src/auth/hooks';

import { usePayeeData } from '../../../hooks';

type UnionConfigurationType = {
  isUnion: boolean;
  weeklyMinimum: string | null;
  incrementOptions: Array<{
    id: string;
    label: string;
    minAmount: string;
    frequency: string;
  }>;
};

interface UseUnionConfigurationProps {
  payeeId?: number;
  configType: 'payment_rates' | 'increments';
}

export const useUnionConfiguration = ({ payeeId, configType }: UseUnionConfigurationProps) => {
  const [unionConfiguration, setUnionConfiguration] = useState<{
    current: UnionConfigurationType;
    previous: UnionConfigurationType;
  }>(() => ({
    current: { isUnion: false, weeklyMinimum: null, incrementOptions: [] },
    previous: { isUnion: false, weeklyMinimum: null, incrementOptions: [] },
  }));

  const { payeeData } = usePayeeData(payeeId);
  const { currentCompany } = useAuthContext();

  const unionConfigs = useMemo(
    () => payeeData?.data?.engagement?.union_config,
    [payeeData?.data?.engagement?.union_config]
  );

  const { previousUnionConfig, currentUnionConfig } = useMemo(
    () => getPreviousAndCurrentUnionConfigs(unionConfigs),
    [unionConfigs]
  );

  const hasJobTitleChanged = useMemo(() => {
    if (!previousUnionConfig && !currentUnionConfig) return false;
    if (!previousUnionConfig && currentUnionConfig) return true;
    if (!currentUnionConfig && previousUnionConfig) return false;
    return previousUnionConfig?.job_title_id !== currentUnionConfig?.job_title_id;
  }, [previousUnionConfig, currentUnionConfig]);

  const currentHasNoJobTitle = useMemo(
    () => !currentUnionConfig?.job_title_id,
    [currentUnionConfig]
  );

  const hasUnionTransition = useMemo(
    () =>
      currentCompany?.union_transition_status === 'pending' ||
      currentCompany?.union_transition_status === 'complete',
    [currentCompany?.union_transition_status]
  );

  const jobTitleId = useMemo(
    () => currentUnionConfig?.job_title_id,
    [currentUnionConfig?.job_title_id]
  );

  const isUnionMember = useMemo(
    () => !!currentUnionConfig?.is_union_member,
    [currentUnionConfig?.is_union_member]
  );

  const { data: currentJobTitleData } = useJobTitleData({
    jobTitleId: Number(jobTitleId) || 0,
    payeeUnionAssociationId: currentUnionConfig?.union_association_id,
  });

  const { data: previousJobTitleData } = useJobTitleData({
    jobTitleId: Number(previousUnionConfig?.job_title_id) || 0,
    payeeUnionAssociationId: previousUnionConfig?.union_association_id,
  });

  const currentMinRate = useApplicableMinimumWeeklyRateForJobTitle(currentJobTitleData);
  const currentIncrementOptions = useJobTitleIncrements(currentJobTitleData);
  const previousMinRate = useApplicableMinimumWeeklyRateForJobTitle(previousJobTitleData);
  const previousIncrementOptions = useJobTitleIncrements(previousJobTitleData);

  useEffect(() => {
    if (currentJobTitleData) {
      setUnionConfiguration((prev) => ({
        ...prev,
        current: {
          isUnion: !!currentUnionConfig?.is_union_member,
          weeklyMinimum: currentMinRate,
          incrementOptions: currentIncrementOptions,
        },
      }));
    }
  }, [
    currentJobTitleData,
    currentUnionConfig?.is_union_member,
    currentMinRate,
    currentIncrementOptions,
  ]);

  useEffect(() => {
    if (previousJobTitleData) {
      setUnionConfiguration((prev) => ({
        ...prev,
        previous: {
          isUnion: !!previousUnionConfig?.is_union_member,
          weeklyMinimum: previousMinRate,
          incrementOptions: previousIncrementOptions,
        },
      }));
    }
  }, [
    previousJobTitleData,
    previousUnionConfig?.is_union_member,
    previousMinRate,
    previousIncrementOptions,
  ]);

  return {
    unionConfiguration,
    unionConfigs,
    previousUnionConfig,
    currentUnionConfig,
    hasJobTitleChanged,
    currentHasNoJobTitle,
    hasUnionTransition,
    jobTitleId,
    isUnionMember,
  };
};
