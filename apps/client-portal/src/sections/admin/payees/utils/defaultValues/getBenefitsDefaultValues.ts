import type { Benefits } from 'src/pages/admin/payees/types';

import type { BenefitsFormData } from '../schemas/benefitsSchema';

interface BenefitsProps {
  benefits?: Benefits;
}

export const getBenefitsDefaultValues = ({ benefits }: BenefitsProps = {}): BenefitsFormData => ({
  opt_in_401k: benefits?.opt_in_401k || null,
  opt_in_401k_percentage: benefits?.opt_in_401k_percentage || null,
});
