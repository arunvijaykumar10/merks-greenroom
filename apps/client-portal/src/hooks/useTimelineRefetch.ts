import { useSelector } from 'src/redux/store';
import { selectCurrentCompanyId } from 'src/redux/slice/selectors';
import { useGetCompanyQuery, useGetTimelineQuery } from 'src/pages/common/companies/api';

export const useTimelineRefetch = () => {
  const currentCompanyId = useSelector(selectCurrentCompanyId);

  const { refetch: refetchTimeline } = useGetTimelineQuery(currentCompanyId || 0, {
    skip: !currentCompanyId,
  });

  const { refetch: refetchCompany } = useGetCompanyQuery(currentCompanyId || 0, {
    skip: !currentCompanyId,
  });

  const refetchAll = () => {
    refetchTimeline();
    refetchCompany();
  };

  return { refetchTimeline, refetchCompany, refetchAll };
};
