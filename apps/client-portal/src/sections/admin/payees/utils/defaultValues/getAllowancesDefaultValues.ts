import type { PayeeAdjustment } from 'src/pages/admin/payees/types';

import type { AllowanceFormData, AllowancesFormData } from '../schemas/allowancesSchema';

interface AllowancesProps {
  adjustments?: PayeeAdjustment[];
}

export const getAllowancesDefaultValues = ({
  adjustments,
}: AllowancesProps = {}): AllowancesFormData => {
  const allowances = adjustments?.filter((adj) => adj.adjustment_type === 'allowance');

  if (!allowances?.length) return null;

  return allowances.map((allowance) => ({
    amount: allowance.amount || null,
    frequency: allowance.frequency || '',
    category: allowance.category || '',
    costCode: allowance.cost_code || '',
  }));
};

export const getAllowanceDefaultValues = (allowance?: PayeeAdjustment): AllowanceFormData => ({
  amount: allowance?.amount || null,
  frequency: allowance?.frequency || '',
  category: allowance?.category || '',
  cost_code: allowance?.cost_code || '',
});
