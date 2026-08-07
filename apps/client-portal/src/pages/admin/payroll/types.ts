export interface PayrollRunFormResponse {
  status: string;
  message: string;
  data: {
    payroll_run: PayrollSchedule;
  };
}

export interface PayrollPeriod {
  period_start: string;
  period_end: string;
}
export interface PayrollSchedule {
  frequency: string;
  company_id: number;
  payroll_config_id: number;
  calculation_mode: string;
  period_start: string;
  period_end: string;
  schedule_day: string;
  payday: string;
  completion_deadline: string;
  processing_deadline: string;
  mailing_deadline: string;
  unpaid_weeks: PayrollPeriod[];
  paid_weeks: PayrollPeriod[];
  available_periods?: PayrollPeriod[]; // For off-cycle payroll
}

export interface AvailablePayee {
  id: number;
  full_name: string;
  payee_type: string;
  onboarded: boolean;
  base_rate: string;
  rate_period: string;
  email: string;
  job_title: string;
}

export interface AvailablePayeesResponse {
  status: string;
  data: {
    available_payees: AvailablePayee[];
  };
}

export interface PayrollEmployeesBulkMutationRequest {
  companyId: number;
  payrollRunId: number;
  user_ids: number[];
}

export type PayrollRun = {
  id: number;
  company_id: number;
  payroll_config_id: number;
  period_start: string;
  period_end: string;
  run_date: string;
  pay_date: string;
  payday: string;
  frequency: 'weekly' | 'biweekly' | 'monthly';
  payroll_type: 'regular' | 'off-cycle';
  related_payroll_id: number | null;
  status: PayrollStatus;
  notes: string | null;
  total_gross_wages: string;
  total_deductions: string;
  total_taxes: string;
  total_net_pay: string;
  processing_fee: string;
  postage_fee: string;
  checks_count: number;
  debit_date: string | null;
  processed_at: string | null;
  discarded_at: string | null;
  is_adjustment_run: boolean;
  adjusts_for_id: number | null;
  created_at: string;
  updated_at: string;
};

export interface PayrollPaymentRates {
  id: number;
  amount: string;
  period: PayrollFrequency;
  pay_rate: string;
  hourly_rate?: string;
  calculated_rate: string;
  earning_code: string | null;
  cost_code: string | null;
  classification: 'default' | 'custom';
  converted_to_frequency?: PayrollFrequency;
}

export interface BreakdownItem {
  id: number;
  name: string;
  rate?: string | number;
  units?: number;
  amount?: string;
  cost_code?: string;
  class_code?: string;
  frequency?: PayrollFrequency;
  source?: 'custom' | 'default';
  category?: string;
}

export type PayrollFrequency = 'hourly' | 'daily' | 'weekly' | 'biweekly' | 'monthly' | 'yearly';

export interface PayrollBreakdownItem {
  rate: string;
  units: string;
  amount: string;
  category: string;
  cost_code: string | null;
}

export interface TaxBreakdownItem {
  amount: string;
  category: string;
  jurisdiction: string;
}

export interface AdditionBreakdownItem {
  amount: string;
  category: string;
  cost_code: string;
}

export interface EmployerFringeBreakdownItem {
  rate: string;
  amount: string;
  category: string;
  union_name: string | null;
  calculation_basis: string;
}

export interface PayrollProRate {
  rate: string;
  units: string;
  prorate: string;
  cost_code?: string;
  class_code?: string;
  auto_populated?: boolean;
}

export interface PayrollSalaryAdjustment {
  id: number;
  name: string;
  category: string;
  rate: string;
  units: string;
  amount: string;
  prorate_data: PayrollProRate;
  cost_code?: string;
  class_code?: string;
}

export type PayrollSalaryAdjustmentMutationParams = Partial<Omit<PayrollSalaryAdjustment, 'id'>> & {
  salary_adjustment_category_id?: number;
};

// API Response interfaces (what comes from backend)
export interface PayrollIncrements {
  id: number;
  name: string;
  description: string | null;
  rate: string;
  units: string;
  amount: string;
  cost_code: string | null;
  class_code: string | null;
  source: 'default' | 'custom';
}

export interface PayrollAllowance {
  id: number;
  name: string;
  category: string;
  type: string;
  amount: string; // API uses amount field
  class_code: string | null;
  cost_code: string | null;
  is_catch_up: boolean;
  source: 'default' | 'custom';
}

export interface PayrollDeductions {
  id: number;
  name: string;
  category: string;
  type: string;
  rate: string;
  units: string;
  amount: string;
  class_code: string | null;
  is_catch_up: boolean;
  source: 'default' | 'custom';
}

export interface PayrollReimbursement {
  id: number;
  name: string;
  description: string;
  amount: string;
  cost_code: string;
  class_code: string | null;
  document_url: string;
}

// Form data interfaces (for frontend forms)
export interface IncrementFormData {
  id?: number;
  increment_type: string;
  description?: string;
  rate: number; // Form uses number
  units: number;
  cost_code?: string;
  class_code?: string;
}

export interface AllowanceFormData {
  id?: number;
  allowance_type: string;
  description?: string;
  amount: number; // Form uses number
  cost_code?: string;
  class_code?: string;
}

export interface DeductionFormData {
  id?: number;
  deduction_type: string;
  deduction_category: 'pre_tax' | 'post_tax';
  rate: number; // Form uses number
  units: number;
  cost_code?: string;
  class_code?: string;
}

export interface ReimbursementFormData {
  id?: number;
  reimbursement_type: string; // API expects reimbursement_type
  amount: number; // Form uses number
  description?: string;
  cost_code: string;
  class_code?: string;
  document?: string;
}

// Legacy mutation params for backward compatibility
export type PayrollIncrementsMutationParams = Partial<Omit<IncrementFormData, 'id'>> & {
  id?: number;
};

export type PayrollDeductionsMutationParams = Partial<Omit<DeductionFormData, 'id'>> & {
  id?: number;
};

export type PayrollAllowanceMutationParams = Partial<Omit<AllowanceFormData, 'id'>> & {
  id?: number;
};

export type PayrollReimbursementMutationParams = Partial<Omit<ReimbursementFormData, 'id'>> & {
  id?: number;
};

export interface PayrollPayBreakDown {
  pay_rate: number;
  earning_code: string;
  frequency: string;
  cost_code: string | null;
}

export interface PayrollEmployeeUpdatePayload {
  base_rate?: number;
  base_units?: number;
  calculation_context?: 'current_period' | 'catch_up';
  payee_id?: number;
  selected_pay_rate_id?: number;
  pay_rate?: number;
  rate_type?: PayrollFrequency;
  earning_code?: string;
  hours?: string;
  pay_breakdown?: {
    pay_rate: number;
    rate_type: PayrollFrequency;
    earning_code: string;
    cost_code?: string;
  };
}

export interface PayrollLineItemEmployee {
  line_item_id: number;
  employee_id: number;
  payee_id: number;
  full_name: string;
  payee_type: string;
  union_type: string;
  union_association_id?: number;
  pay_rate: number;
  pay_breakdown: PayrollPayBreakDown;
  available_pay_rates: PayrollPaymentRates[];
  working_hours: {
    hours: string; // "0", "1", "2", etc.
    hourly_rate: string; // amount string (17.89)
    total_hourly_rate: string;
  };
  salary_adjustments: {
    total: number;
    breakdown: PayrollSalaryAdjustment[];
  };
  increments: {
    total: number;
    breakdown: PayrollIncrements[];
  };
  deductions: {
    total: number;
    breakdown: PayrollDeductions[];
  };
  allowances: {
    total: number;
    breakdown: PayrollAllowance[];
  };
  reimbursements: {
    total: number;
    breakdown: PayrollReimbursement[];
  };
  total_gross_wages: number;
  total_reimbursements_allowances: number;
  net_pay: string;
}

export interface CreatePayrollRunRequest {
  company_id: number;
  payroll_run: {
    period_start: string;
    period_end: string;
    run_date: string;
  };
}

export interface CreatePayrollRunResponse {
  status: string;
  message: string;
  data: {
    payroll_run: PayrollRun;
    line_items: PayrollLineItemEmployee[];
  };
}

export interface CreateOffCyclePayrollResponse {
  id: number;
  period_start: string;
  period_end: string;
  frequency: string;
  payroll_type: string;
  status: string;
  pay_date: string;
  run_date: string;
  purpose?: string;
  related_payroll_id?: number;
  force_supplemental_withholding?: boolean;
  apply_benefits?: boolean;
  apply_post_tax_deductions?: boolean;
}

export interface CreateOffCyclePayrollError {
  errors: string[];
}

// OFF-CYCLE PAYROLL TYPES
export interface OffCyclePayrollRequest {
  company_id: number;
  payroll_run: {
    period_start: string;
    period_end: string;
    pay_date?: string;
    run_date?: string;
    purpose?: string;
    related_payroll_id?: number;
    force_supplemental_withholding?: boolean;
    apply_benefits?: boolean;
    apply_post_tax_deductions?: boolean;
    employee_ids?: number[];
  };
}

export interface OffCyclePayrollDetailsResponse {
  status: string;
  data: {
    available_periods: {
      id: number;
      period_start: string;
      period_end: string;
      status: string;
      display_text: string;
      employees_count: number;
    }[];
    note: string;
  };
}

export interface OffCyclePeriodOption {
  id: string;
  label: string;
  value: {
    period_start: string;
    period_end: string;
  };
}

export interface GetPayrollRunResponse {
  status: string;
  message: string;
  data: {
    payroll_run: PayrollRun;
    line_items: PayrollLineItemEmployee[];
  };
}

export type ThirdPartyType = 'contractor' | 'vendor' | 'agent' | 'manager' | 'child_trust';

export interface ThirdPartyRepresentedEmployee {
  commission_amount: string;
  employee_id: number;
  name: string;
  net_pay: string;
  payee_id: number;
  percentage: number;
}

export interface PayrollThirdParty {
  id: number;
  name: string;
  payee_id: number;
  payroll_line_item_id: number;
  type: ThirdPartyType;
  total_pay: number;
  reimbursements: {
    total: number;
    breakdown: PayrollReimbursement[];
  };
  represented_employees: ThirdPartyRepresentedEmployee[];
}

export interface PayrollParticipantResponse {
  line_items: PayrollThirdParty[];
}

export type PayrollListThirdPartiesResponse = {
  status: string;
  data: {
    contractors: PayrollParticipantResponse[];
    vendors: PayrollParticipantResponse[];
    agents: PayrollParticipantResponse[];
    managers: PayrollParticipantResponse[];
    child_trusts: PayrollParticipantResponse[];
    payroll_run: {
      id: number;
      period_start: string;
      period_end: string;
      frequency: string;
      payday: string;
    };
  };
  pagination: {
    current_page: number;
    total_pages: number;
    total: number;
    limit: number;
    has_next: boolean;
    has_prev: boolean;
    tab_counts: {
      all: number;
      vendor: number;
      contractor: number;
      agent: number;
      manager: number;
      child_trust: number;
    };
  };
};

export interface PayrollOneTimePayee {
  id: number;
  company_name: string;
  ein: string;
  account_number: string;
  routing_number: string;
  bank_name: string;
  addresses_attributes: {
    address_type: string;
    address_line_1: string;
    address_line_2?: string;
    city: string;
    state: string;
    zip_code: string;
  }[];
  cost_code: string | null;
  amount: string | null;
  class_code: string | null;
  receipt?: string;
}
export interface PayrollOneTimePayeeResponse {
  status: string;
  data: {
    one_time_payees: PayrollOneTimePayee[];
    payroll_run: PayrollRun;
  };
}

export interface PayrollLineItemUpdateParams {
  companyId: number;
  payrollRunId: number;
  payrollLineItemId: number;
  payrollLineItem: PayrollEmployeeUpdatePayload;
}

export interface PayrollLineItemResponse {
  status: string;
  data: {
    line_item: PayrollLineItemEmployee;
  };
}

export interface PayrollOneTimePayeeRequest {
  id?: number;
  company_name?: string;
  ein?: string;
  account_number?: string;
  routing_number?: string;
  bank_name?: string;
  addresses_attributes?: {
    address_type?: string;
    address_line_1?: string;
    address_line_2?: string;
    city?: string;
    state?: string;
    zip_code?: string;
  }[];
  cost_code?: string | null;
  amount?: string | null;
  class_code?: string | null;
  receipt?: string;
}

export interface CreateQuickVendorRequest {
  companyId: number;
  payrollRunId: number;
  payroll_one_time_payee: PayrollOneTimePayeeRequest;
}

export interface BasePayrollItem {
  name: string;
  amount: number;
  frequency?: FrequencyType;
  units?: number;
}

export interface PayrollDrawerProps {
  companyId: number;
  payrollRunId: number;
  payrollLineItemId: number;
  onClose: () => void;
  onSave: (data: any[]) => void;
}

export interface DrawerConfig {
  title: string;
  description: string;
  buttonText: string;
  typeLabel: string;
  width?: number;
}

export interface ReimbursementRequest {
  reimbursement_type: string;
  cost_code: string;
  amount: string;
  document?: string;
  description?: string;
  class_code?: string;
}

export type ReimbursementMutationParams = {
  companyId: number;
  payrollRunId: number;
  lineItemId: number;
  payrollReimbursement: Partial<ReimbursementRequest>;
};

export type EditReimbursementMutationParams = ReimbursementMutationParams & {
  reimbursementId: number;
};

export type ReimbursementQueryParams = {
  companyId: number;
  payrollRunId: number;
  lineItemId: number;
  reimbursementId: number;
};

// Common payroll item types
export interface PayrollItemData {
  type: string;
  amount: string;
  unit?: string;
  code?: string;
  class?: string;
}

export interface EditPayrollItemData extends PayrollItemData {
  id: number;
  index?: number;
}

// API Mutation Parameters (what gets sent to backend)
export interface IncrementMutationParams {
  companyId: number;
  payrollRunId: number;
  payrollLineItemId: number;
  payroll_increment: {
    increment_type: string;
    description?: string;
    rate: number;
    units: number;
    cost_code?: string;
    class_code?: string;
  };
}

export interface BulkIncrementsOperationParams {
  companyId: number;
  payrollRunId: number;
  employeeId: number;
  operation: BulkActions;
  increments: {
    increment_type: string;
    description?: string;
    rate: number;
    units: number;
    cost_code?: string;
    class_code?: string;
  }[];
}

export interface BulkAllowancesOperationParams {
  companyId: number;
  payrollRunId: number;
  employeeId: number;
  operation: BulkActions;
  allowances: {
    allowance_type: string;
    description?: string;
    amount: number;
    cost_code?: string;
    class_code?: string;
  }[];
}

export type BulkActions = 'create' | 'update' | 'delete';

export interface BulkSalaryAdjustmentsOperationParams {
  companyId: number;
  payrollRunId: number;
  employeeId: number;
  operation: BulkActions;
  salary_adjustments: PayrollSalaryAdjustment[];
}

export interface BulkReimbursementsOperationParams {
  companyId: number;
  payrollRunId: number;
  employeeId: number;
  operation: BulkActions;
  reimbursements: {
    reimbursement_type: string;
    cost_code: string;
    amount: string;
    document?: string;
    description?: string;
    class_code?: string;
  }[];
}

export interface BulkDeductionsOperationParams {
  companyId: number;
  payrollRunId: number;
  employeeId: number;
  operation: BulkActions;
  deductions: {
    deduction_type: string;
    deduction_category?: 'pre_tax' | 'post_tax';
    rate: number;
    units: number;
    cost_code?: string;
    class_code?: string;
  }[];
}

export interface PayrollSummaryBreakdownItem {
  category: string;
  type: string;
  amount: number;
}

interface PayrollSectionSummary {
  total: number;
  breakdowns: PayrollSummaryBreakdownItem[];
}

interface PayrollTaxSummary {
  total: number;
  employee_taxes: PayrollSectionSummary;
  employer_taxes: PayrollSectionSummary;
}

export interface PayrollGrandTotals {
  total_net_pay: PayrollSectionSummary;
  total_taxes: PayrollTaxSummary;
  total_reimbursements: PayrollSectionSummary;
  total_allowances: PayrollSectionSummary;
  total_benefits: PayrollSectionSummary;
  deductions: PayrollSectionSummary;
  green_room: PayrollSectionSummary;
  postage: PayrollSectionSummary;
  payment_methods: PayrollSectionSummary;
  total_payroll: number;
}

export interface PayrollOverViewResponse {
  data: {
    payroll_run: {
      id: number;
      period_start: string;
      period_end: string;
      frequency: string;
      status: string;
      payday: string;
    };
    total_overall_summary: {
      debit_account: string;
      debit_amount: number;
      checks_issued: number;
      total_payroll: number;
    };
    overall_summary: {
      grand_totals: PayrollGrandTotals;
    };
  };
}

export interface EditIncrementMutationParams extends IncrementMutationParams {
  incrementId: number;
}

export interface IncrementQueryParams {
  companyId: number;
  payrollRunId: number;
  payrollLineItemId: number;
  incrementId: number;
}

// Allowance types
export interface AllowanceMutationParams {
  companyId: number;
  payrollRunId: number;
  payrollLineItemId: number;
  payroll_allowance: {
    allowance_type: string;
    description?: string;
    amount: number;
    cost_code?: string;
    class_code?: string;
  };
}

export interface EditAllowanceMutationParams extends AllowanceMutationParams {
  allowanceId: number;
}

export interface AllowanceQueryParams {
  companyId: number;
  payrollRunId: number;
  payrollLineItemId: number;
  allowanceId: number;
}

// Deduction types
export interface DeductionMutationParams {
  companyId: number;
  payrollRunId: number;
  payrollLineItemId: number;
  payroll_deduction: {
    deduction_type: string;
    deduction_category?: 'pre_tax' | 'post_tax';
    description?: string;
    rate: number;
    units: number;
    cost_code?: string;
    class_code?: string;
  };
}

export interface EditDeductionMutationParams extends DeductionMutationParams {
  deductionId: number;
}

export interface DeductionQueryParams {
  companyId: number;
  payrollRunId: number;
  payrollLineItemId: number;
  deductionId: number;
}

export interface DeductionDeleteParams {
  companyId: number;
  payrollRunId: number;
  payrollLineItemId: number;
  deductionId: number;
}

export interface AllowanceDeleteParams {
  companyId: number;
  payrollRunId: number;
  payrollLineItemId: number;
  allowanceId: number;
}

export interface IncrementDeleteParams {
  companyId: number;
  payrollRunId: number;
  payrollLineItemId: number;
  incrementId: number;
}

export interface SalaryAdjustmentDeleteParams {
  companyId: number;
  payrollRunId: number;
  payrollLineItemId: number;
  salaryAdjustmentId: number;
}

// Salary Adjustment types
export interface SalaryAdjustmentMutationParams {
  companyId: number;
  payrollRunId: number;
  payrollLineItemId: number;
  payroll_salary_adjustment: PayrollSalaryAdjustmentMutationParams;
}

export interface EditSalaryAdjustmentMutationParams extends SalaryAdjustmentMutationParams {
  salaryAdjustmentId: number;
}

export interface SalaryAdjustmentQueryParams {
  companyId: number;
  payrollRunId: number;
  payrollLineItemId: number;
  salaryAdjustmentId: number;
}
export type FrequencyType = 'weekly' | 'daily' | 'monthly' | 'per occurrence';

export interface BasePayrollItem {
  name: string;
  amount: number;
  frequency?: FrequencyType;
  units?: number;
}

export interface PayrollDrawerProps {
  companyId: number;
  payrollRunId: number;
  payrollLineItemId: number;
  onClose: () => void;
  onSave: (data: any[]) => void;
}

export interface DrawerConfig {
  title: string;
  description: string;
  buttonText: string;
  typeLabel: string;
  width?: number;
}

export interface GetIncrementsResponse {
  status: string;
  message: string;
  data: {
    increments: PayrollIncrements[];
  };
}

// Payroll Line Items Types
export interface PayrollLineItemsResponse {
  status: string;
  message: string;
  data: {
    line_items: PayrollLineItemEmployee[];
    payroll_run: PayrollRun;
    pagination?: {
      current_page: number;
      total_pages: number;
      total: number;
      limit: number;
      has_next: boolean;
      has_prev: boolean;
      tab_counts?: {
        all: number;
        vendor: number;
        contractor: number;
        agent: number;
        manager: number;
        child_trust: number;
      };
    };
  };
}

export interface PayrollLineItemQueryParams {
  companyId: number;
  payrollRunId: number;
  employeeId: number;
}

export interface PayrollLineItemPopulateParams {
  companyId: number;
  payrollRunId: number;
  populateType: 'payroll_employee' | 'payroll_third_party' | 'payroll_one_time_payee';
}

export interface PayrollEmployeeUpdateParams {
  companyId: number;
  payrollRunId: number;
  employeeId: number;
  payrollEmployeeDetails: Partial<PayrollEmployeeUpdatePayload>;
}

// Union Reports Types
export interface Employee {
  name: string;
  ssn: string;
  salary: number;
  adjustments: number;
  sickVacation: number;
  gross: number;
  dues: number;
  health: number;
  pension: number;
  k401_1: number;
  k401_3: number;
  defer: string;
}

export interface UnionSummaryEmployee {
  name: string;
  salary: number;
  adjustments?: number;
  vacation_pay?: number;
  gross_salary: number;
  ssn?: string;
  ein?: string;
  company_name?: string;
  breakdown: Record<string, number>;
}

export interface UnionSummaryJobTitle {
  title: string;
  category: string;
  totals: Record<string, number>;
  employees: UnionSummaryEmployee[];
}

export type PayrollStatus = 'draft' | 'pending' | 'processing' | 'partially_paid' | 'paid';

export interface PayrollUnionSummary {
  columns: { label: string; key: string }[];
  id: number;
  name: string;
  code: string;
  totals: Record<string, number>;
  job_titles: UnionSummaryJobTitle[];
  status: PayrollStatus;
  deductions: string[];
  fringes: string[];
}

export interface PayrollUnionSummaryResponse {
  data: {
    payroll_run: {
      id: number;
      period_start: string;
      period_end: string;
      frequency: string;
      payday: string;
      status: string;
    };
    union_summary: { union: PayrollUnionSummary }[];
  };
}

export interface PayrollSummaryResponse {
  payroll_run: PayrollRun;
  department_totals: DepartmentTotal[];
  summary: PayrollTotalsSummary;
}

export interface CategoryBreakdown {
  category: string;
  amount: number | string;
  type?: string;
  rate?: number | string;
  units?: number | string;
  cost_code?: string;
}

export interface WagesSummary {
  total: number;
  salary: {
    total: number;
    breakdowns: CategoryBreakdown[];
  };
  salary_adjustments: {
    total: number;
    breakdowns: CategoryBreakdown[];
  };
  increments: {
    total: number;
    breakdowns: CategoryBreakdown[];
  };
}

export interface CategorySummary {
  total: number;
  breakdowns: CategoryBreakdown[];
}

export interface PayrollLineItemData {
  payment_method: string;
  id: number;
  payee_id: number | null;
  first_name: string;
  last_name: string;
  full_name: string;
  company_name?: string;
  payee_type: string;
  department?: string;
  job_title?: string;
  ssn?: string;
  fein?: string;
  third_party_type?: string;
  one_time_payee_type?: string;
  purpose?: string;
  description?: string;
  amount?: number;
  percentage?: number;
  gross_salary?: number;
  paid?: boolean;
  wages?: {
    total: string;
    salary?: {
      category: string;
      amount: number;
      cost_code?: string;
    };
    increments: {
      total: string;
      breakdowns: CategoryBreakdown[];
    };
    salary_adjustments?: {
      total: string;
      breakdowns: CategoryBreakdown[];
    };
  };
  deductions?: {
    total: number;
    breakdowns: CategoryBreakdown[];
  };
  additions?: {
    total: number;
    breakdowns: CategoryBreakdown[];
  };
  taxes?: {
    total: number;
    breakdowns: CategoryBreakdown[];
  };
  net_pay: number;
  employer_fringe?: {
    total: number;
    breakdowns: CategoryBreakdown[];
  };
}

export interface DepartmentTotal {
  category: string;
  payees_count: number;
  wages: WagesSummary;
  deductions: CategorySummary;
  additions: CategorySummary;
  taxes: CategorySummary;
  net_pay: number;
  employer_fringe: CategorySummary;
  payroll_line_items: { [key: string]: PayrollLineItemData[] };
}

export type PayrollTotalsSummary = {
  employees: {
    count: number;
    wages: {
      total: number;
      salary: {
        total: number;
        breakdowns: CategoryBreakdown[];
      };
      salary_adjustments: {
        total: number;
        breakdowns: CategoryBreakdown[];
      };
      increments: {
        total: number;
        breakdowns: CategoryBreakdown[];
      };
    };
    deductions: {
      total: number;
      breakdowns: CategoryBreakdown[];
    };
    additions: {
      total: number;
      breakdowns: CategoryBreakdown[];
    };
    reimbursements: {
      total: number;
      breakdowns: CategoryBreakdown[];
    };
    taxes: {
      total: number;
      breakdowns: CategoryBreakdown[];
    };
    net_pay: number;
    employer_fringe: {
      total: number;
      breakdowns: CategoryBreakdown[];
    };
    totals: {
      gross_wages: number;
      deductions: number;
      taxes: number;
      reimbursements: number;
      employer_fringe: number;
    };
  };
  vendors: {
    count: number;
    items: {
      total: number;
      breakdowns: CategoryBreakdown[];
    };
    employer_fringe: {
      total: number;
      breakdowns: CategoryBreakdown[];
    };
  };
  contractors: {
    count: number;
    items: {
      total: number;
      breakdowns: CategoryBreakdown[];
    };
    employer_fringe: {
      total: number;
      breakdowns: CategoryBreakdown[];
    };
  };
};

// Payroll History Types
export interface PayrollHistoryLineItem {
  id: number;
  payrollable_type: string;
  payrollable_id: number;
  line_item_data: PayrollLineItemData;
  category: string;
  subcategory: string;
  paid: boolean;
  discarded_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface PayrollHistoryItem {
  id: number;
  company_id: number;
  payroll_config_id: number;
  period_start: string;
  period_end: string;
  run_date: string;
  frequency: string;
  payroll_type: string;
  related_payroll_id: number | null;
  status: string;
  notes: string | null;
  total_gross_wages: string;
  total_deductions: string;
  total_taxes: string;
  total_net_pay: string;
  processing_fee: string;
  postage_fee: string;
  checks_count: number;
  debit_date: string | null;
  processed_at: string | null;
  discarded_at: string | null;
  is_adjustment_run: boolean;
  adjusts_for_id: number | null;
  created_at: string;
  updated_at: string;
  line_items: {
    summary: PayrollTotalsSummary;
    payroll_run: {
      id: number;
      payday: string;
      status: string;
      frequency: string;
      period_end: string;
      period_start: string;
    };
    department_totals: DepartmentTotal[];
  };
}

export type PayrollHistoryResponse = PayrollHistoryItem[];

export interface PayrollHistoryDepartment {
  category: string;
  payroll_line_items: Record<string, PayrollLineItemData[]>;
}

export interface PayrollHistoryLineItems {
  department_totals: PayrollHistoryDepartment[];
}

export interface PayrollLineItemDataWithStatus extends PayrollLineItemData {
  paid: boolean;
  paid_status?: string;
}

export interface SalaryAdjustmentCategory {
  id: number;
  name: string;
  code: string;
  category_type: string;
}

export interface SalaryAdjustmentCategoriesResponse {
  status: string;
  data: SalaryAdjustmentCategory[];
}
export interface OffCycleAvailableEmployeesParams {
  companyId: number;
  period_start: string;
  period_end: string;
}

export interface OffCycleAvailableEmployee {
  id: number;
  name: string;
  payee_type: string;
  department: string;
}

export interface OffCycleAvailableEmployeesResponse {
  status: string;
  data: {
    available_employees: OffCycleAvailableEmployee[];
    total_count: number;
    already_paid_count: number;
  };
}
