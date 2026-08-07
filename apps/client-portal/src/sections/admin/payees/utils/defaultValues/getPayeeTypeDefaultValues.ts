import type { Payee } from 'src/pages/admin/payees/types';

import type { PayeeTypeFormData } from '../schemas/payeeTypeSchema';

interface PayeeTypeProps {
  payee_type?: Payee['payee_type'];
  payable_type?: Payee['payable_type'];
  payee_id?: Payee['id'];
}

export const getPayeeTypeDefaultValues = ({
  payee_type,
  payable_type,
  payee_id,
}: PayeeTypeProps = {}): PayeeTypeFormData => ({
  payee_type: payee_type || '',
  profile_type: payable_type === 'UserProfile' ? 'individual' : 'entity',
  payee_sub_type: payee_type === 'vendor' || payee_type === 'contractor' ? payee_type : undefined,
  selectedPayee: payee_id ? { id: payee_id } : null,
});
