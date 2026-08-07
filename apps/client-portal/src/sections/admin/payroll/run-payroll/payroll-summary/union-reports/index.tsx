import type { PayrollUnionSummary } from 'src/pages/admin/payroll/types';

import { useMemo } from 'react';

import { useRouter, useSearchParams } from 'src/routes/hooks';

import { useSelector } from 'src/redux/store';
import { selectCurrentCompanyId } from 'src/redux/slice/selectors';
import {
  useGetUnionSummaryQuery,
  useSubmitUnionSummaryMutation,
} from 'src/pages/admin/payroll/api';

import { PayrollUnionListView } from './unions-list/components';
import { PayrollUnionDetailView } from './union-detail/components';

export const UnionReportsSection = () => {
  const router = useRouter();
  const searchParams = useSearchParams();
  const currentCompanyId = useSelector(selectCurrentCompanyId);
  const payrollRunId = Number(searchParams.get('id'));
  const selectedUnionId = searchParams.get('unionId');

  const { data: unionReportsResponse, isLoading } = useGetUnionSummaryQuery(
    { companyId: currentCompanyId!, payrollRunId },
    { skip: !currentCompanyId || !payrollRunId }
  );

  const [submitUnionSummary, { isLoading: isSubmitting }] = useSubmitUnionSummaryMutation();

  const unions = useMemo(
    () => unionReportsResponse?.data?.union_summary?.map((item) => item.union) || [],
    [unionReportsResponse]
  );

  const selectedUnion = useMemo(() => {
    if (!selectedUnionId || !unions.length) return null;
    return unions.find((union) => union.id.toString() === selectedUnionId) || null;
  }, [selectedUnionId, unions]);

  const handleViewUnion = (union: PayrollUnionSummary) => {
    const newParams = new URLSearchParams(searchParams);
    newParams.set('unionId', union.id.toString());
    router.push(`?${newParams.toString()}`);
  };

  const handleBackToList = () => {
    const newParams = new URLSearchParams(searchParams);
    newParams.delete('unionId');
    router.push(`?${newParams.toString()}`);
  };

  const handleSubmitUnion = async () => {
    if (!selectedUnion) return;

    try {
      await submitUnionSummary({
        companyId: currentCompanyId!,
        payrollRunId,
        unionId: selectedUnion.id,
        status: 'pending',
      }).unwrap();

      // Optionally go back to list after submission
      handleBackToList();
    } catch (error) {
      console.error('Failed to submit union summary:', error);
    }
  };

  if (isLoading) {
    return <PayrollUnionListView unions={[]} onViewUnion={() => {}} isLoading />;
  }

  return selectedUnion ? (
    <PayrollUnionDetailView
      union={selectedUnion}
      onBack={handleBackToList}
      onSubmit={handleSubmitUnion}
      isSubmitting={isSubmitting}
    />
  ) : (
    <PayrollUnionListView unions={unions} onViewUnion={handleViewUnion} isLoading={isLoading} />
  );
};
