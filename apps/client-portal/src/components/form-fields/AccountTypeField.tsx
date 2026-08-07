import React from 'react';

import { CustomRHFAutoComplete } from './CustomRHFAutoComplete';

import type { RHFAutocompleteProps } from '../hook-form';

type AccountTypeOption = {
  label: string;
  value: string;
};

const ACCOUNT_TYPE_OPTIONS: AccountTypeOption[] = [
  { label: 'Personal Checking', value: 'personal-checking' },
  { label: 'Personal Savings', value: 'personal-savings' },
  { label: 'Business Checking', value: 'business-checking' },
  { label: 'Business Savings', value: 'business-savings' },
];

export const AccountTypeField = ({
  name,
  label,
  ...other
}: Omit<RHFAutocompleteProps, 'options'>) => (
  <CustomRHFAutoComplete
    name={name}
    label={label || 'Account Type'}
    options={ACCOUNT_TYPE_OPTIONS}
    {...other}
  />
);
