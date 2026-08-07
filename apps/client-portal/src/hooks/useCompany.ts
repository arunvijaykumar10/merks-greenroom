import { useGetCompanyQuery } from 'src/pages/common/companies/api';

export const useCompany = (companyId?: number | null) => {
  const id = companyId || 0;
  const { data, error, isLoading, isError, refetch } = useGetCompanyQuery(id, { skip: !companyId });

  return {
    company: data?.data?.company,
    error,
    isLoading,
    isError,
    refetchCompany: refetch,
  };
};
