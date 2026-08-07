import { useMemo } from 'react';

import { useGetRoleQuery } from 'src/pages/common/api';

import { useAuthContext } from 'src/auth/hooks';

interface UseJobTitleDataProps {
  jobTitleId?: number;
  payeeUnionAssociationId?: number | null;
}

export const useJobTitleData = ({ jobTitleId, payeeUnionAssociationId }: UseJobTitleDataProps) => {
  const { currentCompany } = useAuthContext();

  const companyUnionConfig = useMemo(
    () =>
      currentCompany?.union_configs?.find(
        (config) => config.union_association_id === payeeUnionAssociationId
      ),
    [currentCompany?.union_configs, payeeUnionAssociationId]
  );

  const queryParams = useMemo(() => {
    const params: { jobTitleId: number; companyUnionConfigId?: number } = {
      jobTitleId: Number(jobTitleId) || 0,
    };
    if (payeeUnionAssociationId && companyUnionConfig?.id) {
      params.companyUnionConfigId = companyUnionConfig.id;
    }
    return params;
  }, [jobTitleId, payeeUnionAssociationId, companyUnionConfig?.id]);

  const { data, isLoading, error } = useGetRoleQuery(queryParams, {
    skip: !jobTitleId,
  });

  return { data, isLoading, error };
};
