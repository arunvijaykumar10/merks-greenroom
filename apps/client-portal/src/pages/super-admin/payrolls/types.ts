import type {
  WagesSummary,
  PayrollStatus,
  CategorySummary,
  DepartmentTotal,
} from '../../admin/payroll/types';

interface PayrollRunInfo {
  id: number;
  period_start: string;
  period_end: string;
  frequency: string;
  status: PayrollStatus;
  payday: string;
}

interface PayeeInfo {
  name: string;
  amount: number;
  ssn_ein?: string | null;
}

interface EmployeeSummary {
  count: number;
  wages: WagesSummary;
  deductions: CategorySummary;
  additions: CategorySummary;
  reimbursements: CategorySummary;
  taxes: CategorySummary;
  net_pay: number;
  employer_fringe: CategorySummary;
}

interface VendorContractorSummary {
  count: number;
  items: {
    total: number;
    breakdowns: { category: string; amount: number }[];
  };
  employer_fringe: CategorySummary;
  payees: PayeeInfo[];
}

type DepartmentSummary = DepartmentTotal;

interface LineItems {
  payroll_run: PayrollRunInfo;
  summary: {
    employees: EmployeeSummary;
    vendors: VendorContractorSummary;
    contractors: VendorContractorSummary;
  };
  department_totals: DepartmentSummary[];
}

export interface DetailedPayrollRun {
  id: number;
  company_id: number;
  payroll_config_id: number;
  period_start: string;
  period_end: string;
  pay_date: string;
  run_date: string;
  frequency: string;
  ext_api_id: string;
  payroll_type: string;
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
  line_items: LineItems;
}

export type ReviewPayrollRun = DetailedPayrollRun;

export interface PayrollCompany {
  id: number;
  name: string;
  fein?: string;
}

export interface CompanyPayrollHistory {
  company: PayrollCompany;
  payroll_runs: ReviewPayrollRun[];
}

export interface PaginationInfo {
  current_page: number;
  total_pages: number;
  total: number;
  limit: number;
  has_next: boolean;
  has_prev: boolean;
  tab_counts?: {
    all: number;
    pending: number;
    approved: number;
    partially_paid: number;
    completed: number;
  };
}

export interface AllPayrollRunsApiResponse {
  data: CompanyPayrollHistory[];
  pagination: PaginationInfo;
}

export type AllPayrollRunsResponse = CompanyPayrollHistory[];
