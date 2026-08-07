import type { Representative } from 'src/pages/admin/payees/types';

export const getRepFeesAndAuthDefaultvValues = (representative?: Representative) => {
  const hasCheckAuth = representative?.check_authorization_received || false;

  return {
    fee_rehearsal: hasCheckAuth ? '' : representative?.fee_rehearsal_percentage?.toString() || '',
    fee_performance: hasCheckAuth
      ? ''
      : representative?.fee_performance_percentage?.toString() || '',
    is_authorized: representative?.authorized_to_act || false,
    has_check_auth: hasCheckAuth,
  };
};
