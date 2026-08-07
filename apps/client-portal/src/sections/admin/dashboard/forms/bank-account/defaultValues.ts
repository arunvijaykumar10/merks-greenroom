import type { Company } from 'src/pages/common/companies/types';

import { BANK_LIST } from '../../utils';

export const getBankAccountDefaultValues = (company?: Company) => ({
  selectedBank: BANK_LIST.find((b) => b.name === company?.bank_config?.bank_name)?.name || '',
  bankName: company?.bank_config?.bank_name || '',
  accountNumber: company?.bank_config?.account_number || '',
  confirmAccountNumber: company?.bank_config?.account_number || '',
  routing_number_ach: company?.bank_config?.routing_number_ach || '',
  routing_number_wire: company?.bank_config?.routing_number_wire || '',
  accountType: company?.bank_config?.account_type || '',
  authorize: !!company?.bank_config?.authorized,
  defaultMethod: company?.bank_config?.default_method || 'ach',
});
