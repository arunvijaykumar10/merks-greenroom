import type { PayeeAdjustment } from 'src/pages/admin/payees/types';

import _ from 'lodash';

import type { IncrementFormData, IncrementsFormData } from '../schemas/incrementsSchema';

interface IncrementsProps {
  adjustments?: PayeeAdjustment[];
}

export const getIncrementsDefaultValues = ({
  adjustments,
}: IncrementsProps = {}): IncrementsFormData => {
  const increments = adjustments?.filter((adj) => adj.adjustment_type === 'increment');

  if (!increments?.length) return null;

  return increments.map((increment) => ({
    amount: increment.amount || null,
    frequency: increment.frequency || '',
    increment: increment.category || '',
    minAmount: null,
  }));
};

export const getIncrementDefaultValues = ({
  increment,
  minAmount,
}: {
  increment?: PayeeAdjustment;
  minAmount?: string;
} = {}): IncrementFormData => ({
  amount: increment?.amount ?? null,
  frequency: increment?.frequency ?? '',
  increment: increment?.category ?? '',
  minAmount: minAmount ? _.toNumber(minAmount) : null,
});
