import type { UserProfileType } from 'src/pages/common/types';
import type { AddressInfo } from 'src/pages/common/companies/types';

import { getAddressDefaultValues } from './getAddressDefaultValues';

import type { UserProfileFormData } from '../schemas/userProfileSchema';

interface UserProfileProps {
  userProfile?: UserProfileType;
  address?: AddressInfo;
}

export const getUserProfileDefaultValues = ({
  userProfile,
  address,
}: UserProfileProps = {}): UserProfileFormData => ({
  first_name: userProfile?.first_name || '',
  last_name: userProfile?.last_name || '',
  email: userProfile?.email || '',
  phone_number: userProfile?.phone_no || '',
  ssn: userProfile?.ssn || '',
  gender: userProfile?.gender || '',
  dob: userProfile?.dob || '',
  address_attributes: getAddressDefaultValues({ address }),
});
