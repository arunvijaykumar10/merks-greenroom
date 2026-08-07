import { getJobDatesDefaultValues } from './getJobDatesDefaultValues';
import { getChildTrustDefaultValues } from './getChildTrustDefaultValues';
import { getUserProfileDefaultValues } from './getUserProfileDefaultValues';
import { getWorkLocationDefaultValues } from './getWorkLocationDefaultValues';
import { getBusinessProfileDefaultValues } from './getBusinessProfileDefaultValues';

export const getBasicInformationDefaultValues = () => ({
  // Payee type selection
  payee_type: 'employee' as const,
  profile_type: 'individual' as const,

  // Basic Information sections
  personal_info: getUserProfileDefaultValues(),
  business_info: getBusinessProfileDefaultValues(),
  work_location: getWorkLocationDefaultValues(),
  job_dates: getJobDatesDefaultValues(),
  child_trust: getChildTrustDefaultValues(),
});
