import type { PrimaryContact } from 'src/pages/admin/payees/types';

import type { PrimaryContactFormData } from '../schemas/primaryContactSchema';

export const getPrimaryContactDefaultValues = ({
  first_name,
  last_name,
  email,
}: PrimaryContact = {}): PrimaryContactFormData => ({
  first_name: first_name || '',
  last_name: last_name || '',
  email: email || '',
});
