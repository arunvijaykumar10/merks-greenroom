import type { PayeeLineItem, PayeeLineItemRaw } from 'src/pages/admin/reports/types';

import { join, trim } from 'lodash';

export function mapApiToLineItem(item: PayeeLineItemRaw): PayeeLineItem {
  const { payee_details, line_item_id, wages, items } = item;
  return {
    id: line_item_id,
    full_name: trim(join([payee_details.first_name || '', payee_details.last_name || ''], ' ')),
    ssn: payee_details.tax_id,
    payee_type: payee_details.type,
    job_title: payee_details.job_title?.name || null,
    department: payee_details.department,
    work_state: payee_details.work_state,
    residential_state: payee_details.residential_state,
    wages: wages?.total || items?.total || 0,
    gross_salary: wages?.total || items?.total || 0,
    taxes: item.taxes?.total || 0,
    raw: item,
  };
}

export function getPayeeTypeColor(type: string) {
  switch (type) {
    case 'employee':
      return 'primary';
    case 'contractor':
      return 'warning';
    case 'loanout':
      return 'info';
    default:
      return 'default';
  }
}
