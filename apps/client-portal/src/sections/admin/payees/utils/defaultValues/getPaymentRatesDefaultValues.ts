import type { PayeePayRate } from 'src/pages/admin/payees/types';

import type { PaymentRateFormData, PaymentRatesFormData } from '../schemas/paymentRatesSchema';

interface PaymentRatesProps {
  payRates?: PayeePayRate[];
}

export const getPaymentRatesDefaultValues = ({
  payRates,
}: PaymentRatesProps = {}): PaymentRatesFormData => {
  if (!payRates?.length) return null;

  return payRates.map((rate) => ({
    amount: rate.amount || null,
    period: rate.period || '',
    costCode: rate.cost_code || '',
    earningCode: rate.earning_code || '',
    classification: rate.classification || '',
    minAmount: null,
  }));
};

export const getPaymentRateDefaultValues = (rate?: PayeePayRate): PaymentRateFormData => ({
  amount: rate?.amount || null,
  period: rate?.period || '',
  cost_code: rate?.cost_code || '',
  earning_code: rate?.earning_code || '',
});
