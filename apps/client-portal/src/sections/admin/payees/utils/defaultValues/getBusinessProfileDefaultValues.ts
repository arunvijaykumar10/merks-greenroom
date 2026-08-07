import type { BusinessProfileType } from 'src/pages/common/types';
import type { AddressInfo } from 'src/pages/common/companies/types';

import { getAddressDefaultValues } from './getAddressDefaultValues';
import { getPrimaryContactDefaultValues } from './getPrimaryContactDefaultValues';

import type { BusinessProfileFormData } from '../schemas/businessProfileSchema';

interface BusinessProfileProps {
  businessProfile?: BusinessProfileType;
  address?: AddressInfo;
}

export const getBusinessProfileDefaultValues = ({
  businessProfile,
  address,
}: BusinessProfileProps = {}): BusinessProfileFormData => {
  const primaryContact = businessProfile?.primary_contact;

  return {
    entity_name: businessProfile?.company_name || '',
    entity_email: businessProfile?.email || '',
    ein: businessProfile?.fein || '',
    primary_contact_attributes: primaryContact
      ? getPrimaryContactDefaultValues({
          first_name: primaryContact.first_name,
          last_name: primaryContact.last_name,
          email: primaryContact.email,
        })
      : undefined,
    address_attributes: getAddressDefaultValues({ address }),
  };
};
