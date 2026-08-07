import type { AddressInfo } from 'src/pages/common/companies/types';

import type { AddressFormData } from '../schemas/addressSchema';

interface AddressProps {
  address?: AddressInfo;
}

export const getAddressDefaultValues = ({ address }: AddressProps = {}): AddressFormData => ({
  address_1: address?.address_line_1 || '',
  address_2: address?.address_line_2 || '',
  city: address?.city || '',
  state: address?.state || '',
  zip_code: address?.zip_code || '',
});
