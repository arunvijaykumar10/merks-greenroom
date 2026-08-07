import type { Company } from 'src/pages/common/companies/types';

export const getSignatureDefaultValues = (company?: Company) => ({
  signature_policy: company?.signature_type || 'single',
  primary_signature: company?.signature_url || null,
  secondary_signature_type: 'upload',
  secondary_signature: company?.secondary_signature_url || null,
  check_start_number: String(company?.payroll_config?.check_start_number || ''),
  check_delivery_preference: company?.payroll_config?.check_delivery_preference || '',
});
