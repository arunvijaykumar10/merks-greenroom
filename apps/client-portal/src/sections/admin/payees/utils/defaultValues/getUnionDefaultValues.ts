import type { PayeeUnionConfig } from 'src/pages/admin/payees/types';

import type { UnionFormData } from '../schemas/unionSchema';

interface UnionProps {
  unionConfig?: PayeeUnionConfig;
}

export const getUnionDefaultValues = ({ unionConfig }: UnionProps = {}): UnionFormData => ({
  job_title: unionConfig?.job_title_id || '',
  role_name: unionConfig?.role || '',
  department: unionConfig?.department || '',
  union_status: unionConfig?.is_union_member ? 'union' : 'non-union',
  union_name: unionConfig?.union_association_id || '',
});
