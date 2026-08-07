export const ENTITY_TYPES = [
  'Limited Liability Company',
  'Limited Partnership',
  'Corporation',
  'Single-member LLC/Sole Proprietor',
  'Non-Profit',
];

export const LLC_TAX_CLASSIFICATION = [
  {
    label: 'C Corp',
    value: 'c_corp',
  },
  {
    label: 'S Corp',
    value: 's_corp',
  },
  {
    label: 'Partnership',
    value: 'partnership',
  },
];
export const PASSWORD_REGEX = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[\W_]).{8,}$/;

export const STORAGE_KEYS = {
  FORM_VALUES: 'registration_form_values',
  USER_VERIFIED: 'registration_user_verified',
  OTP_VERIFIED: 'registration_otp_verified',
};
