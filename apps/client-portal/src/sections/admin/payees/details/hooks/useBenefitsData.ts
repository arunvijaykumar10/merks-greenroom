import { useMemo } from 'react';

import { usePayeeData } from './usePayeeData';
import { useJobTitleData } from './useJobTitleData';
import { useGetJobTitleBenefits } from './useGetJobTitleBenefits';

export const useBenefitsData = (payeeId?: number) => {
  const { payeeData, engagement, isLoading } = usePayeeData(payeeId);

  const jobTitleId = useMemo(
    () => payeeData?.data?.payee?.job_title?.id,
    [payeeData?.data?.payee?.job_title?.id]
  );

  const payeeUnionAssociationId = useMemo(
    () =>
      payeeData?.data?.engagement?.union_config?.find((config) => config.is_union_member)
        ?.union_association_id,
    [payeeData?.data?.engagement?.union_config]
  );

  const { data: jobTitleResponse } = useJobTitleData({
    jobTitleId: Number(jobTitleId) || 0,
    payeeUnionAssociationId,
  });

  const { has401k, k401MinPercentage } = useGetJobTitleBenefits(jobTitleResponse ?? null);

  const benefits = useMemo(
    () => payeeData?.data?.engagement?.benefits,
    [payeeData?.data?.engagement?.benefits]
  );

  const unionConfigs = useMemo(
    () => payeeData?.data?.engagement?.union_config,
    [payeeData?.data?.engagement?.union_config]
  );

  return {
    isLoading,
    engagement,
    benefits,
    has401k,
    employee401kPercent: k401MinPercentage,
    unionConfigs,
  };
};
