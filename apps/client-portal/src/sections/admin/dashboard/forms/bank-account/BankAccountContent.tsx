import _ from 'lodash';
import { useEffect } from 'react';
import { useWatch, useFormContext } from 'react-hook-form';

import { RHFCheckbox, RHFRadioGroup, RHFAutocomplete } from 'src/components/hook-form';
import {
  NameField,
  AccountTypeField,
  RoutingNumberField,
  AccountNumberField,
} from 'src/components/form-fields';

import { BANK_LIST } from '../../utils';
import { ViewField } from '../components';

interface BankAccountContentProps {
  isViewMode: boolean;
}

export const BankAccountContent = ({ isViewMode }: BankAccountContentProps) => {
  const { setValue, watch, setError, clearErrors } = useFormContext();
  const selectedBank = useWatch({ name: 'selectedBank' });
  const accountNumber = useWatch({ name: 'accountNumber' });
  const confirmAccountNumber = useWatch({ name: 'confirmAccountNumber' });

  const isManualBank = !selectedBank || selectedBank === 'Enter Manually';
  const formData = watch();

  useEffect(() => {
    if (!accountNumber || !confirmAccountNumber) return;

    const isMatch = accountNumber === confirmAccountNumber;

    if (isMatch) {
      clearErrors('confirmAccountNumber');
    } else {
      setError('confirmAccountNumber', {
        type: 'manual',
        message: 'Account Number does not match',
      });
    }
  }, [accountNumber, confirmAccountNumber, setError, clearErrors]);

  useEffect(() => {
    if (!selectedBank) return;

    const bank = BANK_LIST.find((b) => b.name === selectedBank);
    if (bank) {
      setValue('bankName', bank.name);
      setValue('routing_number_ach', bank.routing_number_ach);
      setValue('routing_number_wire', bank.routing_number_wire);
      setValue('accountNumber', null);
      setValue('confirmAccountNumber', null);
      setValue('accountType', null);
      setValue('authorize', false);
    } else if (selectedBank === 'Enter Manually') {
      setValue('bankName', '');
      setValue('routing_number_ach', '');
      setValue('routing_number_wire', '');
      setValue('accountNumber', null);
      setValue('confirmAccountNumber', null);
      setValue('accountType', null);
      setValue('authorize', false);
    }
  }, [selectedBank, setValue]);

  const accountType =
    typeof formData?.accountType === 'object' && formData.accountType
      ? formData.accountType.value
      : formData.accountType || '';

  if (isViewMode) {
    return (
      <>
        <ViewField label="Bank Name" value={formData.bankName} />
        <ViewField label="Routing Number (ACH)" value={formData.routing_number_ach} />
        <ViewField label="Routing Number (Wire)" value={formData.routing_number_wire} />
        <ViewField label="Account Number" value={formData.accountNumber} />
        <ViewField label="Account Type" value={_.startCase(accountType)} />
        <ViewField
          label="Default Method"
          value={formData.defaultMethod === 'ach' ? 'ACH' : 'Wire'}
        />
        <ViewField label="Authorized" value={formData.authorize ? 'Yes' : 'No'} />
      </>
    );
  }

  return (
    <>
      <RHFAutocomplete
        name="selectedBank"
        label="Select Bank or Enter Manually"
        options={['Enter Manually', ...BANK_LIST.map((bank) => bank.name)]}
      />

      <NameField name="bankName" label="Bank Name" disabled={!isManualBank} allowAlphaOnly />

      <RHFRadioGroup
        name="defaultMethod"
        label="Default Routing Number Method"
        options={[
          { label: 'ACH', value: 'ach' },
          { label: 'Wire', value: 'wire' },
        ]}
        row
      />
      <RoutingNumberField
        name="routing_number_ach"
        label="Routing Number (ACH)"
        disabled={!isManualBank}
      />

      <RoutingNumberField
        name="routing_number_wire"
        label="Routing Number (Wire)"
        disabled={!isManualBank}
      />

      <AccountNumberField name="accountNumber" label="Account Number" />

      <AccountNumberField
        name="confirmAccountNumber"
        label="Confirm Account Number"
        isConfirmationField
      />

      <AccountTypeField name="accountType" label="Account Type *" />

      <RHFCheckbox
        name="authorize"
        label="I authorize credit/debit transactions for this account"
      />
    </>
  );
};
