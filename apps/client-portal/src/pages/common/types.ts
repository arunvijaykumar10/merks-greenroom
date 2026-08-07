import type { AddressInfo } from './companies/types';

export interface EmployeeRolesResponse {
  data: EmployeeResponseData;
  message: string;
  status: string;
}

export interface EmployeeResponseData {
  union_roles: UnionRole[];
  non_union_roles: UnionRole[];
}

export interface UnionRole {
  id: number;
  name: string;
  category: string;
  role_type: string;
  level: string;
  union_association_id: number;
  agreement_types: string[];
  created_at: string;
  updated_at: string;
  union_rules: UnionRule[];
}

export interface CompensationItem {
  Rule: string | null;
  Type?: string | null;
  Units?: string | null;
  Amount: string | null;
  Frequency: string;
}

export interface LeavePolicies {
  Vacation?: string | null;
  'Sick Leave'?: string | null;
  'Personal Days'?: string | null;
  'Bereavement Leave'?: string | null;
  [key: string]: string | null | undefined;
}

export interface UnionRuleData {
  title?: string;
  Details?: string;
  Deduction?: Record<string, CompensationItem>;
  'Employer Fringes'?: Record<string, CompensationItem>;
  'Job Title'?: string;
  'Leave Policies'?: LeavePolicies;
  'Weekly Increments'?: Record<string, CompensationItem>;
  'Non-Weekly Compensation'?: Record<string, CompensationItem>;
  'Salary Adjustments'?: Record<string, Record<string, CompensationItem>>;
  'Weekly Minimum'?: string | null;
  agreement_type?: string;
  [key: string]:
    | string
    | null
    | Record<string, CompensationItem>
    | Record<string, Record<string, CompensationItem>>
    | CompensationItem
    | LeavePolicies
    | undefined;
}

export interface UnionRule {
  id: number;
  agreement_type: string;
  effective_from: string;
  rule_data: UnionRuleData;
}

export interface CompanySelectionCompany {
  id: number;
  name: string;
  code: string;
}

export type UnionRoles = UnionRole[];
export interface CompanySelectionResponse {
  status: string;
  message: string;
  data: {
    companies: CompanySelectionCompany[];
  };
}

export interface UserProfileType {
  id: number;
  first_name: string | null;
  last_name: string | null;
  email: string;
  dob: string | null;
  gender: string | null;
  ssn: string | null;
  phone_no: string | null;
  legal_status: string | null;
  super_admin: boolean;
  active: boolean;
  discarded_at: string | null;
  created_at: string;
  updated_at: string;
  addresses?: AddressInfo[];
}

export interface UserProfilesResponse {
  users: UserProfileType[];
}

export interface BusinessProfileType {
  id: number;
  company_name: string | null;
  fein: string | null;
  email: string | null;
  primary_contact_id: number | null;
  primary_contact: {
    id: number;
    first_name: string;
    last_name: string;
    email: string;
  };
  discarded_at: string | null;
  created_at: string;
  updated_at: string;
  addresses?: AddressInfo[];
}

export interface BusinessProfilesResponse {
  business_profiles: BusinessProfileType[];
}

export interface Union {
  id: number;
  name: string;
  code: string;
  available_agreement_types: string[];
  available_levels_by_agreement: Record<string, string[]> | null;
  created_at: string;
  updated_at: string;
}

export interface UnionsResponse {
  unions: Union[];
}

export interface CompanyAdmin {
  id: number;
  profile_id: number;
  comapny_id: number;
  access_role_id: number;
  invited_at: string;
  joined_at: string;
  active: boolean;
  discarded_at: string | null;
  created_at: string;
  updated_at: string;
  name: string | null;
  email: string | null;
  phone_number: string | null;
  role: string | null;
  profile?: {
    id: number;
    first_name: string;
    last_name: string;
    email: string;
    phone_number: string;
  };
  access_role?: {
    id: number;
    name: string;
  };
}

export interface CompanyAdminsResponse {
  admins: CompanyAdmin[];
}

export interface JobTitleResponse {
  id: number;
  name: string;
  category: string;
  role_type: string;
  level: string | null;
  union_association_id: number;
  agreement_type: string;
  union_rules: UnionRule[];
  created_at: string;
  updated_at: string;
}

export interface WorkLocation {
  id: number;
  name: string;
  description?: string;
  company_id?: number | null;
  full_address?: string;
  created_at: string;
  updated_at: string;
}

export interface WorkLocationsResponse {
  data: WorkLocation[];
}

export type PresignedUrlResponse = {
  status: string;
  message: string;
  data: PreSignedData[];
};

export interface PreSignedData {
  signed_id: string;
  key: string;
  direct_upload: {
    url: string;
    headers: {
      'Content-Type': string;
      'Content-MD5': string;
      'Content-Disposition': string;
    };
  };
}

export type PresignedUrlParams = {
  files: {
    filename: string;
    byte_size: number;
    checksum: string;
    content_type: string;
  }[];
};

export interface ExistingUserProfile {
  id: number;
  email: string;
  first_name: string;
  last_name: string;
  phone_no: string;
  dob?: string | null;
  gender?: string | null;
  ssn?: string | null;
  address?: AddressInfo | null;
  is_user: true;
}

export interface ExistingBusinessProfile {
  id: number;
  email: string;
  company_name: string;
  fein: string;
  address?: AddressInfo | null;
  primary_contact?: Pick<
    BusinessProfileType['primary_contact'],
    'first_name' | 'last_name' | 'email'
  > | null;
  payee_id?: number;
  is_user: false;
}

export type ExistingPayeeProfile = ExistingUserProfile | ExistingBusinessProfile;

export interface ExistingPayeesResponse {
  status: string;
  data: ExistingPayeeProfile[];
}

export interface ExcludedEmailsList {
  admins: string[];
  current_company_payees: string[];
  super_admins: string[];
  current_company_payees_exclude_reps: string[];
  current_company_primary_contact_mail: string[];
}

export interface ExcludedEmailsResponse {
  status: string;
  data: ExcludedEmailsList;
}

export interface RadarAutocompleteAddress {
  matched_address: string;
}

export interface RadarAddress {
  address_line_1: string;
  address_line_2: string;
  city: string;
  state: string;
  zip_code: string;
  country: string;
}

export interface RadarSearchResponse {
  addresses: (RadarAutocompleteAddress | RadarAddress)[];
}
