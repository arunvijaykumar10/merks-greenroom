import type { PaymentConfig } from 'src/pages/admin/payees/types';

import { BANK_LIST } from 'src/sections/admin/dashboard/utils/constants';

import { getAddressDefaultValues } from './getAddressDefaultValues';

import type { PaymentFormData, PaymentMethodFormData } from '../schemas/paymentSchema';

interface PaymentProps {
  paymentConfig?: PaymentConfig;
}

const getPaymentMethodDefaultValues = ({
  paymentConfig,
}: PaymentProps = {}): PaymentMethodFormData => {
  const mailingAddress = paymentConfig?.mailing_address;
  const matchedBank = BANK_LIST.find((bank) => bank.name === paymentConfig?.bank_name);

  return {
    method: paymentConfig?.payment_method || 'direct_deposit',
    selectedBank: matchedBank ? matchedBank.name : 'Enter Manually',
    bankName: paymentConfig?.bank_name || '',
    accountHolderName: paymentConfig?.account_holder_name || '',
    routingNumber: paymentConfig?.routing_number || '',
    accountNumber: paymentConfig?.bank_account_number || '',
    confirmAccountNumber: paymentConfig?.bank_account_number || '',
    accountType: paymentConfig?.account_type || '',
    mailing: mailingAddress ? getAddressDefaultValues({ address: mailingAddress }) : undefined,
  };
};

export const getPaymentDefaultValues = ({ paymentConfig }: PaymentProps = {}): PaymentFormData => ({
  payee: getPaymentMethodDefaultValues({ paymentConfig }),
  childTrust: null,
});

export { getPaymentMethodDefaultValues };
