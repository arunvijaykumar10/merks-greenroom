import type { PayeeAdjustment } from 'src/pages/admin/payees/types';

import type { AllowanceFormData } from '../schemas/allowancesSchema';

export const getSingleAllowanceDefaultValues = (
  allowance?: PayeeAdjustment
): AllowanceFormData => ({
  amount: allowance?.amount || null,
  frequency: allowance?.frequency || '',
  category: allowance?.category || '',
  cost_code: allowance?.cost_code || '',
});

export const getEmptyAllowanceDefaultValues = (): AllowanceFormData => ({
  amount: null,
  frequency: '',
  category: '',
  cost_code: '',
});
