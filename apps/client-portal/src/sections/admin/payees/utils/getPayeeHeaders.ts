import type { PayeeType } from 'src/pages/admin/payees/types';

interface PayeeHeaderConfig {
  personalInfo: string;
  businessInfo: string;
  workCompensation: string;
  taxInformation: string;
  paymentDetails: string;
  representatives: string;
  documents: string;
}

const createHeaders = (
  payeeType: string,
  personalLabel?: string,
  businessLabel?: string
): PayeeHeaderConfig => ({
  personalInfo: personalLabel || `${payeeType}'s Personal Information`,
  businessInfo: businessLabel || `${payeeType}'s Business Information`,
  workCompensation: `${payeeType}'s Work & Compensation`,
  taxInformation: `${payeeType}'s Tax Information`,
  paymentDetails: `${payeeType}'s Payment Details`,
  representatives: `${payeeType}'s Representatives`,
  documents: `${payeeType}'s Documents`,
});

export const getPayeeHeaders = (
  payeeType: PayeeType,
  profileType: 'individual' | 'entity' = 'individual'
): PayeeHeaderConfig => {
  switch (payeeType) {
    case 'employee':
      return createHeaders('Employee');
    case 'loanout':
      return createHeaders('Loanout', "Loanout's Individual Profile", "Loanout's Entity Profile");
    case 'contractor':
    case 'vendor':
      return createHeaders(payeeType.charAt(0).toUpperCase() + payeeType.slice(1));
    default:
      return {
        personalInfo: 'Personal Information',
        businessInfo: 'Business Information',
        workCompensation: 'Work & Compensation',
        taxInformation: 'Tax Information',
        paymentDetails: 'Payment Details',
        representatives: 'Representatives',
        documents: 'Documents',
      };
  }
};

export const getPayeeSectionTitle = (
  payeeType: PayeeType,
  section: keyof PayeeHeaderConfig,
  profileType: 'individual' | 'entity' = 'individual'
): string => {
  const headers = getPayeeHeaders(payeeType, profileType);
  return headers[section];
};
