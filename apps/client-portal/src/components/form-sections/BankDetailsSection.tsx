import { useEffect } from 'react';
import { useFormContext } from 'react-hook-form';

import { Box, Stack } from '@mui/material';

import {
  NameField,
  AccountTypeField,
  RoutingNumberField,
  AccountNumberField,
} from 'src/components/form-fields';

export const BankDetailsSection = ({
  prefix,
  isRequired = false,
}: {
  prefix: string;
  isRequired?: boolean;
}) => {
  const { watch, setError, clearErrors } = useFormContext();
  const accountNumber = watch(`${prefix}.accountNumber`);
  const confirmAccountNumber = watch(`${prefix}.confirmAccountNumber`);

  useEffect(() => {
    const hasAccountNumber = !!accountNumber;
    const hasConfirmAccountNumber = !!confirmAccountNumber;

    clearErrors([`${prefix}.accountNumber`, `${prefix}.confirmAccountNumber`]);

    if (hasAccountNumber && !hasConfirmAccountNumber) {
      setError(`${prefix}.confirmAccountNumber`, {
        type: 'manual',
        message: 'Confirm account number is required',
      });
    }

    if (!hasAccountNumber && hasConfirmAccountNumber) {
      setError(`${prefix}.accountNumber`, {
        type: 'manual',
        message: 'Account number is required',
      });
    }

    if (hasAccountNumber && hasConfirmAccountNumber && accountNumber !== confirmAccountNumber) {
      setError(`${prefix}.confirmAccountNumber`, {
        type: 'manual',
        message: 'Account numbers do not match',
      });
    }
  }, [accountNumber, confirmAccountNumber, setError, clearErrors, prefix]);

  return (
    <Stack spacing={3}>
      <Stack direction="row" spacing={2} flexWrap="wrap">
        <Box flex={1} minWidth={250}>
          <NameField
            name={`${prefix}.bankName`}
            label={`Bank Name${isRequired ? ' *' : ''}`}
            allowAlphaOnly
          />
        </Box>
        <Box flex={1} minWidth={250}>
          <NameField
            name={`${prefix}.accountHolderName`}
            label={`Account Holder Name${isRequired ? ' *' : ''}`}
          />
        </Box>
      </Stack>

      <Stack direction="row" spacing={2} flexWrap="wrap">
        <Box flex={1} minWidth={250}>
          <RoutingNumberField
            name={`${prefix}.routingNumber`}
            label={`Routing Number${isRequired ? ' *' : ''}`}
          />
        </Box>
        <Box flex={1} minWidth={250}>
          <AccountTypeField
            name={`${prefix}.accountType`}
            label={`Account Type${isRequired ? ' *' : ''}`}
          />
        </Box>
      </Stack>

      <Stack direction="row" spacing={2} flexWrap="wrap">
        <Box flex={1} minWidth={250}>
          <AccountNumberField
            name={`${prefix}.accountNumber`}
            label={`Account Number${isRequired ? ' *' : ''}`}
          />
        </Box>
        <Box flex={1} minWidth={250}>
          <AccountNumberField
            name={`${prefix}.confirmAccountNumber`}
            label={`Confirm Account Number${isRequired ? ' *' : ''}`}
            isConfirmationField
          />
        </Box>
      </Stack>
    </Stack>
  );
};
