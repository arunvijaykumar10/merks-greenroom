import dayjs from 'dayjs';
import { useMemo } from 'react';
import { useSelector } from 'react-redux';

import { selectCurrentCompanyId } from 'src/redux/slice/selectors';
import { useAcknowledgeUnionTransitionMutation } from 'src/pages/admin/payees/api';

import { useAuthContext } from 'src/auth/hooks';

import { usePayeeData } from './usePayeeData';

export const useUnionTransitionAcknowledgement = (payeeId?: number) => {
  const currentCompanyId = useSelector(selectCurrentCompanyId);
  const { payeeData } = usePayeeData(payeeId);

  const { currentCompany } = useAuthContext();

  const [acknowledgeTransition] = useAcknowledgeUnionTransitionMutation();

  const isCompanyUnionTransitionPending = useMemo(
    () => currentCompany?.union_transition_status === 'pending',
    [currentCompany?.union_transition_status]
  );

  const payrollStartDate = useMemo(() => {
    const startDate = currentCompany?.payroll_config?.start_date;
    if (!startDate) return startDate;

    const date = dayjs(startDate);
    return date.day() === 1 ? startDate : date.day(1).add(1, 'week').format('YYYY-MM-DD');
  }, [currentCompany?.payroll_config?.start_date]);

  const acknowledgment = useMemo(
    () => payeeData?.data?.payee?.union_transition_acknowledgment,
    [payeeData?.data?.payee?.union_transition_acknowledgment]
  );

  const isAcknowledged = useMemo(() => {
    if (!acknowledgment) return !isCompanyUnionTransitionPending;
    return (
      acknowledgment.acknowledged.union &&
      acknowledgment.acknowledged.pay_rate &&
      acknowledgment.acknowledged.increment
    );
  }, [acknowledgment, isCompanyUnionTransitionPending]);

  const handleAcknowledge = async (type: 'union' | 'pay_rate' | 'increment') => {
    if (!acknowledgment || !currentCompany?.id) return;

    try {
      await acknowledgeTransition({
        companyId: currentCompanyId,
        acknowledgmentId: acknowledgment.id,
        acknowledgment_type: type,
      }).unwrap();
    } catch (error) {
      const apiError = error as { data?: { error?: string } };
      throw new Error(apiError.data?.error || 'Failed to acknowledge transition');
    }
  };

  return {
    isCompanyUnionTransitionPending,
    acknowledgment,
    isAcknowledged,
    payrollStartDate,
    handleAcknowledge,
    isUnionAcknowledged: acknowledgment?.acknowledged?.union || false,
    isPayRateAcknowledged: acknowledgment?.acknowledged?.pay_rate || false,
    isIncrementAcknowledged: acknowledgment?.acknowledged?.increment || false,
  };
};
