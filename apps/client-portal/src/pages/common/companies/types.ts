export type FillingStatus = 'complete' | 'incomplete' | 'partially_complete';

export interface BankConfig {
  id?: number;
  bank_name?: string;
  routing_number_ach?: number | string;
  routing_number_wire?: number | string;
  account_number?: number | string;
  account_type?: string;
  authorized?: boolean;
  approved?: boolean;
  filling_status?: FillingStatus;
  active?: boolean;
  default_method?: string;
}

export interface BankConfigResponse {
  data: BankConfig;
  message: string;
  status: string;
}

export type SignaturePolicy = 'single' | 'double';

export interface PayrollConfig {
  id?: number;
  frequency?: string;
  period?: string;
  start_date?: string;
  check_start_number?: number;
  filling_status?: FillingStatus;
  approved?: boolean;
  check_delivery_preference?: string;
}

export interface PayrollConfigResponse {
  data: {
    payroll_config: PayrollConfig;
  };
  message: string;
  status: string;
}

export interface AddressInfo {
  id?: number;
  address_type?: string;
  address_line_1?: string;
  address_line_2?: string;
  city?: string;
  state?: string;
  zip_code?: string;
  country?: string;
  active_from: string;
  active_until: null | string;
}

export interface CostCode {
  code_class: string;
  code_number: string;
  expense_description: string;
  expense_name: string;
  id: number;
}

export type CompanyUnionTransitionStatus = 'stable' | 'pending' | 'complete';

export interface Company {
  id: number;
  name: string;
  code: string;
  fein: string;
  has_class_codes: boolean;
  phone: string;
  production_end_date?: string;
  signature_type?: SignaturePolicy;
  signature_url?: string;
  secondary_signature_url?: string | null;
  company_cost_codes?: CostCode[];
  company_cost_code_type?: 'boilerplate' | 'custom';
  company_tax_parameters?: CompanyTaxParameters[];
  company_type: string;
  company_sub_type?: string | null;
  approved: boolean;
  suspended?: boolean;
  created_at: string;
  updated_at: string;
  onboarded: boolean;
  addresses: AddressInfo[];
  bank_config?: BankConfig;
  union_configs?: CompanyUnionConfig[];
  payroll_config?: PayrollConfig;
  review_status?: string;
  submitted_at?: string;
  reviewed_at?: string;
  filing_authorized?: boolean;
  bank_authorized?: boolean;
  union_transition_status?: CompanyUnionTransitionStatus;
  union_transition_target?: boolean;
  union_transition_started_at?: string;
  effective_start_date?: string;
}

export type UnionType = 'union' | 'non-union';

export interface CompanyAgreementTypeConfiguration {
  employer_id?: string;
  production_title?: string;
  business_representative?: string;
}
export interface CompanyUnionConfig {
  id?: number;
  union_type: UnionType;
  union_association_id?: number | null;
  union_name?: string;
  agreement_type?: string | null;
  agreement_type_level?: string | null;
  agreement_type_configuration?: CompanyAgreementTypeConfiguration;
  active?: boolean;
  approved?: boolean;
  filling_status?: FillingStatus;
  created_at?: string;
  updated_at?: string;
}

export interface CreateCompanyUnionConfigParams {
  companyId: number;
  company_union_configuration: Partial<CompanyUnionConfig>;
}

export interface UpdateCompanyUnionConfigParams extends CreateCompanyUnionConfigParams {
  id: number;
  settings?: boolean;
  effective_date?: string;
}

export interface AllCompanyResponse {
  companies: Company[];
  pagination: {
    page: number;
    pages: number;
    count: number;
    limit: number;
    has_next: number | null;
    has_prev: number | null;
  };
}

export interface UnionConfigResponse {
  data: {
    company_union_configurations: CompanyUnionConfig[];
  };
  message: string;
  status: string;
}

export interface CompanyResponse {
  data: {
    company: Company;
  };
  message: string;
  status: string;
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

export type UpdateCompanyParams = {
  id: number;
  company: Partial<Omit<Company, 'addresses_attributes'>> & {
    addresses_attributes?: Partial<AddressInfo>[];
    payroll_config_attributes?: Partial<PayrollConfig>;
  };
};

export interface CostCodesResponse {
  status: string;
  message: string;
  data: CostCode[];
}

export interface CustomDocument {
  name: string;
  doc_type: string;
  source: string;
  required?: boolean;
  id?: number;
}

export interface TaxFiling {
  id: number;
  company_id: number;
  filing_type: string;
  due_at: string;
  created_at: string;
  updated_at: string;
}

export interface TaxFilingsResponse {
  tax_filings: TaxFiling[];
}

export interface UpsertTaxFilingRequest {
  companyId: number;
  tax_filings: Array<{
    id?: number;
    filing_type: string;
    due_at?: string;
  }>;
}

// API Error Types
export interface ApiError {
  status: string;
  message: string;
  errors: string[];
  details?: {
    error?: {
      type?: string;
      message?: string;
      input_errors?: Array<{
        message: string;
        field: string;
        field_path: string[];
      }>;
    };
  };
}

export interface ApiErrorResponse {
  data?: ApiError;
}

// RTK Query Mutation Result Types
export interface RTKMutationResult<T = void> {
  data?: T;
  error?: {
    status?: number;
    data?: ApiError;
  };
}

export interface MutationResponse<T = void> {
  data?: T;
  error?: {
    data?: ApiError;
  };
}

// Company Mutation Types (actual RTK Query return types)
export type CreateCompanyMutationResult = RTKMutationResult<CompanyResponse>;
export type UpdateCompanyMutationResult = RTKMutationResult<Company>;
export type CreatePayrollConfigMutationResult = RTKMutationResult<PayrollConfig>;
export type UpdatePayrollConfigMutationResult = RTKMutationResult<PayrollConfig>;

export type CompletionStatus = 'not_started' | 'partially_completed' | 'completed' | 'skipped';

// Timeline Types
export interface TimelineStep {
  title: string;
  status: CompletionStatus;
  completed_at: string | null;
  skipped_at: string | null;
  started_at: string | null;
  description: string;
  should_require_review: boolean;
}

export interface TimelineResponse {
  steps: TimelineStep[];
  onboarded: boolean;
}

// Update Company Parameters with proper typing
export interface UpdateCompanyRequest {
  companyId: number;
  company: UpdateCompanyParams['company'];
}

export interface CreatePayrollConfigRequest {
  companyId: number;
  payroll_config: Partial<PayrollConfig>;
}

export interface UpdatePayrollConfigRequest {
  companyId: number;
  payroll_config: Partial<PayrollConfig>;
}

export interface CompanyTaxParameters {
  id: number;
  ext_api_id: string;
  tax_param_details: TaxParamDetails;
  tax_param_value: string; // JSON string containing {value: string|null, applied_for: boolean}
  created_at: string;
  updated_at: string;
}

export interface TaxParamValue {
  value: string | null;
  applied_for: boolean;
}

export interface TaxParamDetails {
  id: string;
  tax: string | null;
  name: string;
  type: 'string' | 'select';
  label: string;
  options: TaxOption[] | null;
  setting: Record<string, unknown> | null;
  editable: boolean;
  submitter: 'company';
  depends_on: DependsOn | null;
  help_links: Record<string, unknown> | null;
  definitions: Record<string, unknown> | null;
  description: string;
  jurisdiction: string;
  default_value: string | null;
  valid_formats: ValidFormat[] | null;
  effective_datable: boolean;
  can_be_applied_for: boolean;
}

export interface TaxOption {
  label: string;
  value: string;
}

export interface DependsOn {
  id: string;
  name: string;
  value_matches: string[];
}

export interface ValidFormat {
  format: string;
}

export interface UpdateCompanyTaxPayload {
  id: string;
  applied_for: boolean;
  value: string | boolean | null;
}
