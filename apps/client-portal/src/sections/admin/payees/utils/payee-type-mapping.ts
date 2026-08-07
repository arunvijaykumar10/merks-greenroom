export const getPayeeTypeMapping = (apiPayeeType?: string) => {
  switch (apiPayeeType) {
    case 'vendor':
      return { payee_type: 'vendor_contractor' as const, payee_sub_type: 'vendor' as const };
    case 'contractor':
      return { payee_type: 'vendor_contractor' as const, payee_sub_type: 'contractor' as const };
    case 'loanout':
      return { payee_type: 'loanout' as const, payee_sub_type: 'vendor' as const };
    case 'employee':
    default:
      return { payee_type: 'employee' as const, payee_sub_type: 'vendor' as const };
  }
};
