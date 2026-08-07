import type { AddressInfo } from 'src/pages/common/companies/types';
import type { UnionRole, UserProfileType, BusinessProfileType } from 'src/pages/common/types';

export interface PayeeParams {
  payee_type?: 'employee' | 'loanout' | 'vendor' | 'contractor';
  job_start_date?: string | null;
  job_end_date?: string | null;
  work_location_id?: number | null;
  i9_data?: DocumentParams;
}

export interface AddressParams {
  address_line_1?: string | null;
  city?: string | null;
  state?: string | null;
  zip_code?: string | null;
  address_line_2?: string | null;
  address_type?: string | null;
}

export interface CreatePersonRequest {
  company_id: number;
  payee?: PayeeParams;
  payable?: UserPayableParams | { business_profile: BusineeProfileParams };
}

export interface UserPayableParams {
  access_role_id?: number;
  profile?: UserProfileParams;
}

export interface UserProfileParams {
  first_name?: string | null;
  last_name?: string | null;
  email?: string | null;
  dob?: string | null;
  gender?: string | null;
  ssn?: string | null;
  phone_no?: string | null;
  legal_status?: string | null;
  address?: AddressParams;
}

export interface CreateBusinessRequest {
  company_id: number;
  payee?: PayeeParams;
  payable?: { business_profile: BusineeProfileParams } | UserPayableParams;
}

export interface PrimaryContact {
  first_name?: string | null;
  last_name?: string | null;
  email?: string | null;
}

export interface BusineeProfileParams {
  company_name?: string | null;
  fein?: string | null;
  email?: string | null;
  phone_no?: string | null;
  address?: AddressParams;
  primary_contact_attributes?: PrimaryContact;
}

export interface DocumentParams {
  document_number?: string;
  document_issuing_authority?: string;
  document_expiration_date?: string;
  not_expired?: boolean;
  document?: string;
  document_type?: string;
}

export interface UpdatePersonRequest extends Omit<CreatePersonRequest, 'company_id'> {
  company_id: number;
  payee_id: number;
}

export interface UpdateBusinessRequest extends Omit<CreateBusinessRequest, 'company_id'> {
  company_id: number;
  payee_id: number;
}

export interface UpdateBenefitsParams {
  opt_in_401k?: boolean;
  opt_in_401k_percentage?: string | number | null;
}

export interface CreatePayeeEngagementsRequest {
  company_id: number;
  payee_id: number;
  internal_payee_engagement: {
    benefits: UpdateBenefitsParams;
  };
}

export interface UpdatePayeeEngagementsRequest extends CreatePayeeEngagementsRequest {
  engagement_id: number;
}

export interface GetPayeeEngagementRequest {
  payee_id: number;
  engagement_id: number;
}

export interface CreatePayeeUnionConfigsRequest {
  company_id: number;
  payee_id: number;
  payee_union_config: {
    is_union_member?: boolean;
    union_association_id?: number | null;
    job_title?: number | null;
    role?: string | null;
    department?: string | null;
  };
}

export interface UpdatePayeeUnionConfigsRequest extends CreatePayeeUnionConfigsRequest {
  union_config_id: number;
}

export interface CreatePayeeRepresenativesRequest {
  company_id: number;
  payee_id: number;
  representatives: RepresentativeRequest[];
}

export type RepresentativeRequest = {
  id?: number;
  email?: string;
  representative_type?: 'manager' | 'agent';
  authorized_to_act?: boolean;
  check_authorization_received?: boolean;
  fee_rehearsal_percentage?: string | number;
  fee_performance_percentage?: string | number;
};

export interface UpdatePayeeRepresenativesRequest {
  company_id: number;
  payee_id: number;
  representative_id: number;
  representative: RepresentativeRequest;
}

export interface GetPayeeRepresentativeRequest {
  company_id: number;
  payee_id: number;
  representative_id: number;
}

export interface CreatePayeeChildTrustConfigsRequest {
  company_id: number;
  payee_id: number;
  payee_child_trust_config: {
    trust_name?: string;
    beneficiary_name?: string;
    trust_percentage?: string | number;
    effective_date?: string;
    termination_date?: string;
  };
}

export interface UpdatePayeeChildTrustConfigsRequest extends CreatePayeeChildTrustConfigsRequest {
  child_trust_id: number;
}

export type PaymentMethod = 'direct_deposit' | 'check';

export interface BankCheckParams {
  payment_method: PaymentMethod;
  mailing_address?: {
    address_type?: string;
    address_line_1?: string;
    address_line_2?: string;
    city?: string;
    state?: string;
    zip_code?: string;
  };
}

export interface DirectDepositParams {
  payment_method?: PaymentMethod;
  bank_name?: string;
  routing_number?: string;
  bank_account_number?: string;
  account_holder_name?: string;
  account_type?: string;
}

export interface UpdatePayeeChildTrustConfigsBankRequest {
  company_id: number;
  payee_id?: number | null;
  child_trust_id?: number | null;
  payment_config: BankCheckParams | DirectDepositParams;
}

export interface DeletePayeeChildTrustConfigsRequest {
  company_id: number;
  payee_id: number;
  child_trust_id: number;
}

export interface PayRate {
  amount: number | string;
  period: string;
  cost_code: string;
  earning_code: string;
  classification?: string;
}

export interface CreatePayeePayRateRequest {
  company_id: number;
  payee_id: number;
  pay_rates: PayRate[];
}

export interface UpdatePayeePayRateRequest {
  company_id: number;
  pay_rate_id: number;
  payee_id: number;
  payee_pay_rate: PayRate;
}

export interface Adjustment {
  id?: number;
  adjustment_type?: string;
  category?: string;
  amount?: number | string;
  frequency?: string;
  cost_code?: string;
}

export interface CreatePayeeAdjustmentRequest {
  company_id: number;
  payee_id: number;
  adjustments: Adjustment[];
}

export interface UpdatePayeeAdjustmentRequest {
  company_id: number;
  payee_id: number;
  adjustment_id: number;
  adjustment: Adjustment;
}

export interface OnBoardingDocsRequest {
  document_category: string;
  document_type: string;
  signed_at: string;
  file: string;
  title?: string;
}

export interface CreatePayeeOnboardingDocsRequest {
  company_id: number;
  payee_id: number;
  documents: OnBoardingDocsRequest[];
}

export interface UpdatePayeeOnboardingDocsRequest {
  company_id: number;
  payee_id: number;
  document_id: number;
  document: OnBoardingDocsRequest;
}

export interface W4DataParams {
  filing_status?: string;
  multiple_jobs?: boolean;
  dependents_amount?: number | null;
  other_income?: number | null;
  deductions?: number | null;
  federal_additional_withholding?: number | null;
}

export interface StateDataParams {
  res_state_code?: string;
  state_filing_status?: string;
  state_additional_withholding?: number | null;
  state_reduced_withholding?: number | null;
  withholding_code?: string;
  total_allowances?: number | null;
  additional_deductions?: number | null;
}

export interface NYStateDataParams {
  ny_filing_status?: string;
  ny_allowances?: number | null;
  ny_additional_withholding?: number | null;
  nyc_allowances?: number | null;
  nyc_additional_withholding?: number | null;
}

export interface W9DataParams {
  name?: string;
  federal_tax_classification?: string;
  exempt_payee_code?: string;
  fatca_exemption_code?: string;
}

export interface UpdateEmpTaxProfileRequest {
  payee_id: number;
  tax_profile: {
    w4_data?: W4DataParams;
    state_data?: StateDataParams;
    ny_state_data?: NYStateDataParams;
    w9_data?: {};
  };
}

export interface UpdateVenContLoanTaxProfileRequest {
  payee_id: number;
  tax_profile: {
    w4_data?: {};
    state_data?: {};
    ny_state_data?: {};
    w9_data?: W9DataParams;
  };
}

export type CreatePayeePaymentConfig = Omit<
  UpdatePayeeChildTrustConfigsBankRequest,
  'child_trust_id'
> & { company_id: number };

export type UpdatePayeePaymentConfig = Omit<
  UpdatePayeeChildTrustConfigsBankRequest,
  'child_trust_id'
> & { company_id: number; payment_config_id: number };

export type I9Data = {
  created_at: string | undefined;
  document_number?: string;
  document_issuing_authority?: string;
  not_expired?: boolean;
  document_type?: string;
  document_expiration_date?: string;
  document?: string;
};

export type UserProfile = {
  id?: number;
  first_name?: string;
  last_name?: string;
  email?: string;
  phone_no?: string | null;
  ssn?: string;
  gender?: string;
  dob?: string | null;
  super_admin?: boolean;
  legal_status: string;
};

export type BusinessProfile = {
  id?: number;
  company_name?: string;
  email?: string;
  phone_no?: string | null;
  fein?: string;
  primary_contact?: {
    id?: number;
    first_name?: string;
    last_name?: string;
    email?: string;
  };
};

export type W4Data = {
  deductions?: number;
  other_income?: number;
  filing_status?: string;
  multiple_jobs?: boolean;
  dependents_amount?: number;
  federal_additional_withholding?: number;
};

export type StateData = {
  res_state_code?: string;
  total_allowances?: number;
  withholding_code?: string;
  state_filing_status?: string;
  additional_deductions?: number;
  state_reduced_withholding?: number;
  state_additional_withholding?: number;
};

export type NYStateData = {
  ny_allowances?: number;
  nyc_allowances?: number;
  ny_filing_status?: string;
  ny_additional_withholding?: number;
  nyc_additional_withholding?: number;
};

export type W9Data = {
  name?: string;
  federal_tax_classification?: string;
  exempt_payee_code?: string;
  fatca_exemption_code?: string;
};

export type PayeeUnionConfig = {
  id?: number;
  internal_payee_engagement_id?: number;
  union_association_id?: number | null;
  union_name?: string;
  is_union_member?: boolean | string;
  department?: string;
  role?: string;
  job_title_id?: number;
  job_title?: string;
  created_at?: string;
  updated_at?: string;
  effective_start_date?: string | null;
  effective_end_date?: string | null;
  union?: {
    id?: number;
    union_name?: string;
  };
};

export type Representative = {
  id: number;
  email: string;
  fein?: string;
  representative_type: string;
  authorized_to_act: boolean;
  check_authorization_received: boolean;
  fee_rehearsal_percentage: string | number;
  fee_performance_percentage?: string | number;
  onboarded: boolean;
  payee_id: number;
  created_at?: string;
  updated_at?: string;
  agency_name?: string;
};

export type RepresentedPayee = {
  id: number;
  name: string;
  email: string;
  representative_type: string;
  onboarded: boolean;
  is_authorized: boolean;
  has_check_authorization: boolean;
  fee_performance_percentage: string | number;
  fee_rehearsal_percentage: string | number;
};

export type PayeePayRate = {
  id?: number;
  internal_payee_engagement_id: number;
  amount?: number;
  period?: string;
  cost_code?: string;
  effective_start_date?: string;
  earning_code?: string;
  classification: string;
  created_at: string;
  updated_at: string;
};

export type PayeeAdjustment = {
  id?: number;
  internal_payee_engagement_id: number;
  adjustment_type?: 'increment' | 'allowance';
  category?: string;
  amount?: number;
  cost_code?: string;
  effective_start_date?: string;
  frequency?: string;
  created_at: string;
  updated_at: string;
};

export type PayeeChildTrustConfig = {
  id?: number;
  trust_percentage?: string | number;
  trust_name?: string;
  beneficiary_name?: string;
  effective_start_date?: string;
  termination_date?: string | null;
  created_at?: string;
  updated_at?: string;
};

export type PayeeDataType = {
  payee?: Payee;
  engagement?: Engagement;
};

export type GetPayeeResponse = {
  status?: string;
  message?: string;
  data?: PayeeDataType;
};

export type ListPayeeRepresentativesResponse = {
  status?: string;
  message?: string;
  data?: {
    representatives: Representative[];
  };
};

export type ListPayeesResponse = {
  status?: string;
  message?: string;
  payees: Payee[];
  pagination?: {
    count: number;
    page: number;
    per_page: number;
    pages: number;
    has_next: boolean;
    has_prev: boolean;
    tab_counts: {
      all: number;
      employee: number;
      loanout: number;
      vendor: number;
      contractor: number;
    };
  };
};

export type CreatePayeeResponse = {
  status?: string;
  message?: string;
  data?: PayeeDataType;
};

export type UpdatePayeeResponse = {
  status?: string;
  message?: string;
  data?: Payee;
};

export type PayeeEngagementResponse = {
  status?: string;
  message?: string;
  data?: Engagement;
};

export type PayeeRepresentativeResponse = {
  status?: string;
  message?: string;
  data?: { representative: Representative };
};

export type PayeeMutationResponse = {
  status?: string;
  message?: string;
  data?: any;
};

export type AccountType = 'checking' | 'savings';
export interface PaymentConfig {
  id: number;
  payment_method?: PaymentMethod;
  account_type: AccountType;
  bank_name: string;
  routing_number: string;
  bank_account_number: string;
  account_holder_name: string;
  mailing_address?: AddressInfo;
}

export interface UnionConfig {
  id: number;
  union_association_id: number;
  union_name?: string;
  job_title_id: number;
  is_union_member: boolean;
  role: string;
  department: string;
}

export interface Benefits {
  opt_in_401k: boolean;
  opt_in_401k_percentage?: number | string;
}

export type Engagement = {
  id: number;
  benefits?: Benefits;
  union_config?: PayeeUnionConfig[];
  representatives?: Representative[];
  payee_rates?: PayeePayRate[];
  payee_adjustments?: PayeeAdjustment[];
  child_trust?: PayeeChildTrustConfig;
  child_trust_payment_config?: PaymentConfig;
};

export type ListEngagement = {
  id: number;
  benefits?: Benefits;
  union_config?: PayeeUnionConfig;
  representatives?: Representative[];
  payee_rates?: PayeePayRate[];
  payee_adjustments?: PayeeAdjustment[];
  child_trust?: PayeeChildTrustConfig;
  child_trust_payment_config?: PaymentConfig;
};

export interface UploadedBy {
  id: number;
  name: string;
}
export interface OnboardingDocs {
  id: number;
  document_category: string;
  document_type: string;
  title: string | null;
  signed_at: string | null;
  uploaded_by: UploadedBy;
  file_url: string;
  created_at: string;
  updated_at: string;
  documentable_type: string;
  documentable_id: number;
  uploaded_by_id: number;
  version: number;
  replaces_document_id: number | null;
  discarded_at: string | null;
}

export type PayeeTaxProfiles = PayeeJurisdictionTaxProfile[];

export interface PayeeJurisdictionTaxProfileFormDataElement {
  name: string;
  value: string;
}

export interface PayeeJurisdictionTaxProfile {
  id: number;
  jurisdiction: string;
  ext_api_id: string;
  form_parameters: PayeeTaxFormParameter[];
  form_data: PayeeJurisdictionTaxProfileFormDataElement[];
}

export interface PayeeTaxFormParameter {
  name: string;
  type:
    | 'select'
    | 'currency'
    | 'number'
    | 'text'
    | 'checkbox'
    | 'date'
    | 'multiselect'
    | 'file'
    | 'textarea';
  label: string;
  value: string | number | null;
  options: PayeeTaxFormOption[] | null;
  required: boolean;
  depends_on: PayeeTaxDependsOn | null;
  description: string;
}

export interface PayeeTaxFormOption {
  label: string;
  value: string | number;
}

export interface PayeeTaxDependsOn {
  name: string;
  value_matches: string;
}
export interface WorkLocation {
  id: number;
  name: string;
  description?: string;
  full_address?: string;
}

export type PayeeType = 'employee' | 'loanout' | 'vendor' | 'contractor';

export interface UnionTransitionAcknowledgment {
  id: number;
  acknowledged: {
    union: boolean;
    pay_rate: boolean;
    increment: boolean;
  };
  acknowledged_at: string | null;
  acknowledged_by_id: number | null;
}

export interface Payee {
  id: number;
  payee_type: PayeeType;
  payable_type: string;
  payable_id: number;
  is_rep?: boolean;
  job_start_date: string;
  union_transition_acknowledgment: UnionTransitionAcknowledgment | null;
  job_end_date?: string;
  work_location?: WorkLocation;
  i9_data: I9Data;
  validation_document_url?: string;
  onboarded: boolean;
  onboarding_status_details?: string[];
  created_at: string;
  tax_profiles?: PayeeTaxProfiles;
  payment_config?: PaymentConfig;
  user_profile?: UserProfileType;
  business_profile?: BusinessProfileType;
  onboarding_documents?: OnboardingDocs[];
  email: string;
  name: string;
  addresses: AddressInfo[];
  loanout_addresses: AddressInfo[];
  job_title?: UnionRole;
  engagement?: ListEngagement;
  represented_payees?: RepresentedPayee[];
}

export interface PayeesIndexResponse {
  status: string;
  message: string;
  data: {
    payees: Payee[];
  };
}

export type StepperType = 'Payee Details' | 'Work Authorization' | 'Tax Elections' | 'Payment';

export interface PayeeOption {
  id: number;
  payee_name: string;
  email: string;
  payee_type: 'employee' | 'loanout' | 'vendor_contractor';
  payee_sub_type?: 'vendor' | 'contractor';
  first_name?: string;
  last_name?: string;
  entity_name?: string;
  gender?: string;
  dob?: string;
  ssn?: string;
  ein?: string;
  address_1?: string;
  address_2?: string;
  city?: string;
  state?: string;
  zip_code?: string;
  category_type?: string;
  label: string;
}

export type AdjustmentFormData = {
  id: number;
  amount: string;
  category?: string;
  frequency?: string;
  adjustment_type?: string;
};

export type FormPayRate = {
  id?: number;
  amount?: number | string;
  period?: { label?: string; value?: string } | string;
  costCode?: string | { label?: string; value?: string };
  earningCode?: { label?: string; value?: string } | string | null;
};

export type RepresentativeType = 'agent' | 'manager';

// API Error Types
export interface ApiError {
  status: string;
  message: string;
  error: string;
  errors: string[];
}

export interface ApiErrorResponse {
  data?: ApiError;
}

export interface UnionTransitionAcknowledgment {
  id: number;
  company_id: number;
  payee_id: number;
  acknowledged: {
    union: boolean;
    pay_rate: boolean;
    increment: boolean;
  };
  acknowledged_at: string | null;
  acknowledged_by_id: number | null;
  created_at: string;
  updated_at: string;
}

export interface UnionTransitionAcknowledgmentsResponse {
  status: string;
  data: UnionTransitionAcknowledgment[];
}

export interface AcknowledgeUnionTransitionRequest {
  companyId: number;
  acknowledgmentId: number;
  acknowledgment_type: 'union' | 'pay_rate' | 'increment';
}

export interface AcknowledgeUnionTransitionResponse {
  status: string;
  message: string;
  data: UnionTransitionAcknowledgment;
}
