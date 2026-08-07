import { STORAGE_KEYS } from '../view/constants';

export const clearRegistrationData = () => {
  localStorage.removeItem(STORAGE_KEYS.FORM_VALUES);
  localStorage.removeItem(STORAGE_KEYS.USER_VERIFIED);
  localStorage.removeItem(STORAGE_KEYS.OTP_VERIFIED);
  localStorage.removeItem('registration_data');
  localStorage.removeItem('fein_validation_failed');
  localStorage.removeItem('email_conflict');
};

export const preserveFormData = (formValues: any) => {
  const preservedValues = {
    entity_name: formValues.entity_name || '',
    entity_type: formValues.entity_type || '',
    entity_sub_type: formValues.entity_sub_type || '',
    first_name: formValues.first_name || '',
    last_name: formValues.last_name || '',
    roles: formValues.roles || null,
    email_address: formValues.email_address || '',
  };

  localStorage.setItem(STORAGE_KEYS.FORM_VALUES, JSON.stringify(preservedValues));
};

export const getFailedRegistrationState = () => ({
  hasFeinError: localStorage.getItem('fein_validation_failed') === 'true',
  hasEmailConflict: localStorage.getItem('email_conflict') === 'true',
});

export const setFailedRegistrationState = (type: 'fein' | 'email' | 'clear') => {
  if (type === 'clear') {
    localStorage.removeItem('fein_validation_failed');
    localStorage.removeItem('email_conflict');
  } else if (type === 'fein') {
    localStorage.setItem('fein_validation_failed', 'true');
  } else if (type === 'email') {
    localStorage.setItem('email_conflict', 'true');
  }
};

export const getRegistrationErrorMessage = (error: any): string => {
  const errorMsg =
    error instanceof Error ? error.message : 'Registration failed. Please try again.';

  if (errorMsg.includes('already exists') && errorMsg.includes('email')) {
    return 'This email was used in a previous registration attempt. You can continue with the same email after correcting any issues.';
  }

  if (errorMsg.includes('FEIN') && errorMsg.includes('already exists')) {
    return 'This FEIN is already registered with another company. Please verify your FEIN or contact support if you believe this is an error.';
  }

  return errorMsg;
};

export const clearFailedRegistration = async (email: string) => {
  try {
    clearRegistrationData();
  } catch (error) {
    console.error('Error clearing failed registration:', error);
  }
};
