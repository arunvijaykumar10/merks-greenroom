import type { PayeeChildTrustConfig } from 'src/pages/admin/payees/types';

import type { ChildTrustFormData } from '../schemas/childTrustSchema';

interface ChildTrustProps {
  childTrust?: PayeeChildTrustConfig;
}

export const getChildTrustDefaultValues = ({
  childTrust,
}: ChildTrustProps = {}): ChildTrustFormData => ({
  has_child_trust: childTrust ? true : null,
  trust_name: childTrust?.trust_name || '',
  trust_percentage: childTrust?.trust_percentage || null,
  beneficiary_name: childTrust?.beneficiary_name || '',
});
