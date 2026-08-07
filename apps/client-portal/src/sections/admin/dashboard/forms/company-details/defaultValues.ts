import type { Company } from 'src/pages/common/companies/types';

import _ from 'lodash';

import { LLC_TAX_CLASSIFICATION } from 'src/auth/view/constants';

export const getCompanyDetailsDefaultValues = (company?: Company) => {
  const currentAddress = _.find(company?.addresses, (address) => address.active_until === null);
  return {
    entity_name: company?.name || '',
    entity_type: company?.company_type || '',
    entity_sub_type: company?.company_sub_type
      ? LLC_TAX_CLASSIFICATION.find((item) => item.value === company.company_sub_type) || ''
      : '',
    has_class_codes: company?.has_class_codes,
    role: '',
    fein: company?.fein || '',
    phone_number: company?.phone || '',
    address: {
      address_1: currentAddress?.address_line_1 || '',
      address_2: currentAddress?.address_line_2 || '',
      city: currentAddress?.city || '',
      state: currentAddress?.state || 'NY',
      zip_code: currentAddress?.zip_code || '',
    },
    payroll_config: {
      pay_frequency: company?.payroll_config?.frequency || 'weekly',
      pay_period: company?.payroll_config?.period || 'In Arrears',
      pay_schedule_start_date: company?.payroll_config?.start_date
        ? company.payroll_config.start_date
        : null,
    },
  };
};
