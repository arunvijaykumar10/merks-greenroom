import type { PaymentConfig } from 'src/pages/admin/payees/types';

import _ from 'lodash';
import { useFormContext } from 'react-hook-form';

import { Box, Chip, Typography } from '@mui/material';

import { RHFAutocomplete } from 'src/components/hook-form';
import { AddressSection } from 'src/components/form-sections/AddressSection';
import { CustomRHFAutoComplete } from 'src/components/form-fields/CustomRHFAutoComplete';
import { NameField, AccountNumberField, RoutingNumberField } from 'src/components/form-fields';

import { BANK_LIST } from 'src/sections/admin/dashboard/utils/constants';

interface PaymentMethodLayoutProps {
  isEditing: boolean;
  paymentConfig?: PaymentConfig;
  prefix?: string;
}

export const PaymentMethodLayout = ({
  isEditing,
  paymentConfig,
  prefix = 'payment_config',
}: PaymentMethodLayoutProps) => {
  const { watch, setValue } = useFormContext();
  const selectedMethod = watch(`${prefix}.method`);
  const selectedBank = watch(`${prefix}.selectedBank`);
  const methodValue =
    _.isObject(selectedMethod) && 'value' in selectedMethod ? selectedMethod.value : selectedMethod;
  const isDirectDeposit =
    isEditing || !paymentConfig
      ? methodValue === 'direct_deposit'
      : paymentConfig?.payment_method === 'direct_deposit';

  const onChangeSelectedBank = (_event: React.SyntheticEvent, newValue: unknown) => {
    const bankName = typeof newValue === 'string' ? newValue : null;
    const bank = BANK_LIST.find((value) => value.name === bankName);

    setValue(`${prefix}.selectedBank`, bankName);

    if (bank) {
      setValue(`${prefix}.bankName`, bank.name);
      setValue(`${prefix}.routingNumber`, bank.routing_number_ach);
    } else {
      setValue(`${prefix}.bankName`, '');
      setValue(`${prefix}.routingNumber`, '');
    }
  };

  const isManualEntry = selectedBank === 'Enter Manually';

  if (isEditing || !paymentConfig) {
    return (
      <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
        <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 2 }}>
          <Box sx={{ minWidth: 200, flex: 1 }}>
            <CustomRHFAutoComplete
              name={`${prefix}.method`}
              label="Payment Method *"
              options={[
                { label: 'Direct Deposit', value: 'direct_deposit' },
                { label: 'Check', value: 'check' },
              ]}
            />
          </Box>
        </Box>

        {isDirectDeposit && (
          <>
            <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 2 }}>
              <Box sx={{ minWidth: 200, flex: 1 }}>
                <RHFAutocomplete
                  name={`${prefix}.selectedBank`}
                  label="Select Bank"
                  options={['Enter Manually', ...BANK_LIST.map((bank) => bank.name)]}
                  onChange={onChangeSelectedBank}
                />
              </Box>
            </Box>

            <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 2 }}>
              <Box sx={{ minWidth: 200, flex: 1 }}>
                <NameField
                  name={`${prefix}.bankName`}
                  label="Bank Name *"
                  disabled={!isManualEntry}
                />
              </Box>
              <Box sx={{ minWidth: 200, flex: 1 }}>
                <NameField name={`${prefix}.accountHolderName`} label="Account Holder Name *" />
              </Box>
            </Box>

            <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 2 }}>
              <Box sx={{ minWidth: 200, flex: 1 }}>
                <RoutingNumberField
                  name={`${prefix}.routingNumber`}
                  label="Routing Number *"
                  disabled={!isManualEntry}
                />
              </Box>
              <Box sx={{ minWidth: 200, flex: 1 }}>
                <CustomRHFAutoComplete
                  name={`${prefix}.accountType`}
                  label="Account Type *"
                  options={[
                    { label: 'Checking', value: 'checking' },
                    { label: 'Savings', value: 'savings' },
                  ]}
                />
              </Box>
            </Box>

            <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 2 }}>
              <Box sx={{ minWidth: 200, flex: 1 }}>
                <AccountNumberField name={`${prefix}.accountNumber`} label="Account Number *" />
              </Box>
              <Box sx={{ minWidth: 200, flex: 1 }}>
                <AccountNumberField
                  name={`${prefix}.confirmAccountNumber`}
                  label="Confirm Account Number *"
                  isConfirmationField
                />
              </Box>
            </Box>
          </>
        )}

        {!isDirectDeposit && <AddressSection prefix={`${prefix}.mailing`} isRequired />}
      </Box>
    );
  }

  if (!paymentConfig) {
    return null;
  }

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
      <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 2 }}>
        <Box sx={{ minWidth: 200, flex: 1 }}>
          <Typography variant="body2" color="text.secondary">
            Payment Method
          </Typography>
          <Chip
            label={paymentConfig?.payment_method ? _.startCase(paymentConfig.payment_method) : '-'}
            size="small"
            sx={{ mt: 0.5, textTransform: 'capitalize' }}
          />
        </Box>
      </Box>

      {isDirectDeposit && (
        <>
          <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 2 }}>
            <Box sx={{ minWidth: 200, flex: 1 }}>
              <Typography variant="body2" color="text.secondary">
                Bank Name
              </Typography>
              <Typography variant="body1">{paymentConfig.bank_name || '-'}</Typography>
            </Box>
            <Box sx={{ minWidth: 200, flex: 1 }}>
              <Typography variant="body2" color="text.secondary">
                Account Holder
              </Typography>
              <Typography variant="body1">{paymentConfig.account_holder_name || '-'}</Typography>
            </Box>
          </Box>

          <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 2 }}>
            <Box sx={{ minWidth: 200, flex: 1 }}>
              <Typography variant="body2" color="text.secondary">
                Routing Number
              </Typography>
              <Typography variant="body1">
                {paymentConfig.routing_number
                  ? `****${paymentConfig.routing_number.slice(-4)}`
                  : '-'}
              </Typography>
            </Box>
            <Box sx={{ minWidth: 200, flex: 1 }}>
              <Typography variant="body2" color="text.secondary">
                Account Type
              </Typography>
              <Typography variant="body1" sx={{ textTransform: 'capitalize' }}>
                {paymentConfig.account_type || '-'}
              </Typography>
            </Box>
          </Box>

          <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 2 }}>
            <Box sx={{ minWidth: 200, flex: 1 }}>
              <Typography variant="body2" color="text.secondary">
                Account Number
              </Typography>
              <Typography variant="body1">
                {paymentConfig.bank_account_number
                  ? `****${paymentConfig.bank_account_number.slice(-4)}`
                  : '-'}
              </Typography>
            </Box>
            <Box sx={{ minWidth: 200, flex: 1 }} />
          </Box>
        </>
      )}

      {!isDirectDeposit && paymentConfig.mailing_address && (
        <>
          <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 2 }}>
            <Box sx={{ minWidth: 200, flex: 1 }}>
              <Typography variant="body2" color="text.secondary">
                Address Line 1
              </Typography>
              <Typography variant="body1">
                {paymentConfig.mailing_address.address_line_1 || '-'}
              </Typography>
            </Box>
            <Box sx={{ minWidth: 200, flex: 1 }}>
              <Typography variant="body2" color="text.secondary">
                Address Line 2
              </Typography>
              <Typography variant="body1">
                {paymentConfig.mailing_address.address_line_2 || '-'}
              </Typography>
            </Box>
          </Box>

          <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 2 }}>
            <Box sx={{ minWidth: 200, flex: 1 }}>
              <Typography variant="body2" color="text.secondary">
                City
              </Typography>
              <Typography variant="body1">{paymentConfig.mailing_address.city || '-'}</Typography>
            </Box>
            <Box sx={{ minWidth: 200, flex: 1 }}>
              <Typography variant="body2" color="text.secondary">
                State
              </Typography>
              <Typography variant="body1">{paymentConfig.mailing_address.state || '-'}</Typography>
            </Box>
          </Box>

          <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 2 }}>
            <Box sx={{ minWidth: 200, flex: 1 }}>
              <Typography variant="body2" color="text.secondary">
                Zip Code
              </Typography>
              <Typography variant="body1">
                {paymentConfig.mailing_address.zip_code || '-'}
              </Typography>
            </Box>
            <Box sx={{ minWidth: 200, flex: 1 }} />
          </Box>
        </>
      )}
    </Box>
  );
};
