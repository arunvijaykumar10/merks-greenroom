import { useEffect } from 'react';
import { useFormContext } from 'react-hook-form';

import { Stack, Paper, Divider, Typography } from '@mui/material';

import { AddressSection } from './AddressSection';
import { CustomRHFAutoComplete } from '../form-fields';
import { BankDetailsSection } from './BankDetailsSection';

interface PaymentMethodSectionProps {
  prefix: string;
  title: string;
  isRequired?: boolean;
}

export const PAYMENT_METHOD_OPTIONS = [
  { label: 'Direct Deposit', value: 'direct_deposit' },
  { label: 'Check', value: 'check' },
];

export const PaymentMethodSection = ({
  prefix,
  title,
  isRequired = false,
}: PaymentMethodSectionProps) => {
  const { watch, setValue } = useFormContext();
  const paymentMethod = watch(`${prefix}.method`);
  const methodValue =
    typeof paymentMethod === 'object' && paymentMethod ? paymentMethod.value : paymentMethod;

  useEffect(() => {
    if (typeof paymentMethod === 'string') {
      const option = PAYMENT_METHOD_OPTIONS.find((opt) => opt.value === paymentMethod);
      if (option) {
        setValue(`${prefix}.method`, option);
      }
    }
  });

  return (
    <Paper variant="outlined" sx={{ p: 3, borderRadius: 2 }}>
      <Typography variant="h6" sx={{ mb: 3 }}>
        {title}
      </Typography>
      <Stack spacing={3}>
        <CustomRHFAutoComplete
          name={`${prefix}.method`}
          label={`Payment Method ${isRequired ? '*' : ''}`}
          options={PAYMENT_METHOD_OPTIONS}
        />
        <Divider />
        {methodValue && (
          <Typography variant="subtitle1">
            {methodValue === 'direct_deposit' ? 'Bank Details' : 'Mailing Address'}
          </Typography>
        )}
        {methodValue === 'direct_deposit' && (
          <BankDetailsSection prefix={prefix} isRequired={isRequired} />
        )}
        {methodValue === 'check' && (
          <AddressSection prefix={`${prefix}.mailing`} isRequired={isRequired} />
        )}
      </Stack>
    </Paper>
  );
};
