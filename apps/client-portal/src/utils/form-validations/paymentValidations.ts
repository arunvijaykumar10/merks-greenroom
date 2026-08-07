import { validateCity } from './cityValidation';
import { validateName } from './nameValidation';
import { validateAddress } from './addressValidation';
import { validateZipCode } from './zipCodeValidation';
import { validateRoutingNumber } from './routingNumberValidation';
import { validateAccountNumber } from './accountNumberValidation';
import { validateMatch, validateRequired } from './generalValidations';

export const validateBankDetails = (data: any, prefix: string) => {
  const errors: Record<string, string> = {};

  const bankNameError = validateName({ value: data[`${prefix}.bankName`], label: 'Bank Name' });
  if (bankNameError) errors[`${prefix}.bankName`] = bankNameError;

  const holderNameError = validateName({
    value: data[`${prefix}.accountHolderName`],
    label: 'Account Holder Name',
    isRequired: true,
  });
  if (holderNameError) errors[`${prefix}.accountHolderName`] = holderNameError;

  const routingError =
    validateRequired({ value: data[`${prefix}.routingNumber`], label: 'Routing Number' }) ||
    validateRoutingNumber(data[`${prefix}.routingNumber`]);
  if (routingError) errors[`${prefix}.routingNumber`] = routingError;

  const accountError =
    validateRequired({ value: data[`${prefix}.accountNumber`], label: 'Account Number' }) ||
    validateAccountNumber(data[`${prefix}.accountNumber`]);
  if (accountError) errors[`${prefix}.accountNumber`] = accountError;

  const confirmAccountError =
    validateRequired({
      value: data[`${prefix}.confirmAccountNumber`],
      label: 'Confirm Account Number',
    }) ||
    validateMatch({
      value1: data[`${prefix}.accountNumber`],
      value2: data[`${prefix}.confirmAccountNumber`],
      label: 'Account numbers',
    });
  if (confirmAccountError) errors[`${prefix}.confirmAccountNumber`] = confirmAccountError;

  const accountTypeError = validateRequired({
    value: data[`${prefix}.accountType`],
    label: 'Account Type',
  });
  if (accountTypeError) errors[`${prefix}.accountType`] = accountTypeError;

  return errors;
};

export const validateMailingAddress = (data: any, prefix: string) => {
  const errors: Record<string, string> = {};

  const address1Error = validateAddress({
    value: data[`${prefix}.mailing.address_1`],
    label: 'Address 1',
    isRequired: true,
  });
  if (address1Error) errors[`${prefix}.mailing.address_1`] = address1Error;

  if (data[`${prefix}.mailing.address_2`]) {
    const address2Error = validateAddress({
      value: data[`${prefix}.mailing.address_2`],
      label: 'Address 2',
    });
    if (address2Error) errors[`${prefix}.mailing.address_2`] = address2Error;
  }

  const cityError = validateCity({
    value: data[`${prefix}.mailing.city`],
    label: 'City',
    isRequired: true,
  });
  if (cityError) errors[`${prefix}.mailing.city`] = cityError;

  const stateError = validateRequired({ value: data[`${prefix}.mailing.state`], label: 'State' });
  if (stateError) errors[`${prefix}.mailing.state`] = stateError;

  const zipError = validateZipCode({
    value: data[`${prefix}.mailing.zip_code`],
    label: 'ZIP Code',
    isRequired: true,
  });
  if (zipError) errors[`${prefix}.mailing.zip_code`] = zipError;

  return errors;
};

export const validatePaymentMethod = (data: any, prefix: string) => {
  const errors: Record<string, string> = {};

  const methodError = validateRequired({
    value: data[`${prefix}.method`],
    label: 'Payment Method',
  });
  if (methodError) {
    errors[`${prefix}.method`] = methodError;
    return errors;
  }

  const method =
    typeof data[`${prefix}.method`] === 'object'
      ? data[`${prefix}.method`]?.value
      : data[`${prefix}.method`];

  if (method === 'direct_deposit') {
    Object.assign(errors, validateBankDetails(data, prefix));
  } else if (method === 'check') {
    Object.assign(errors, validateMailingAddress(data, prefix));
  }

  return errors;
};
