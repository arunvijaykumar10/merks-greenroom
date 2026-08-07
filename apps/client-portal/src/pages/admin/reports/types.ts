export interface ConsolidatedReportParams {
  companyId: number;
  report_start_date: string;
  report_end_date: string;
}

export interface ReportPeriod {
  start_date: string;
  end_date: string;
  payroll_runs_count: number;
  total_gross_wages?: number;
  total_net_pay?: number;
}

export interface Breakdown {
  category: string;
  type: string;
  amount: number;
}

export interface Wages {
  total: number;
  salary: {
    total_salary: number;
    salary_performance: number;
    salary_rehearsal: number;
  };
  salary_adjustments: {
    total: number;
    breakdowns: Breakdown[];
  };
  increments: {
    total: number;
    breakdowns: Breakdown[];
  };
}

export interface DeductionsAdditions {
  total: number;
  breakdowns: Breakdown[];
}

export interface EmployerFringe {
  total: number;
  breakdowns: Breakdown[];
}

export interface EmployeeSummary {
  count: number;
  wages: Wages;
  deductions: DeductionsAdditions;
  additions: DeductionsAdditions;
  reimbursements: DeductionsAdditions;
  taxes: DeductionsAdditions;
  net_pay: number;
  employer_fringe: EmployerFringe;
}

export interface LoanoutSummary {
  count: number;
  wages: Wages;
  deductions: DeductionsAdditions;
  additions: DeductionsAdditions;
  reimbursements: DeductionsAdditions;
  taxes: DeductionsAdditions;
  net_pay: number;
  employer_fringe: EmployerFringe;
}

export interface VendorContractorSummary {
  count: number;
  items: {
    total: number;
    breakdowns: { category: string; amount: number }[];
  };
  employer_fringe: EmployerFringe;
}

export interface BillsSummary {
  count: number;
  items: {
    total: number;
    breakdowns: { category: string; amount: number }[];
  };
  employer_fringe: EmployerFringe;
}

export interface Summary {
  employees: EmployeeSummary;
  loanouts: LoanoutSummary;
  vendors: VendorContractorSummary;
  contractors: VendorContractorSummary;
  bills: BillsSummary;
}

export interface ConsolidatedReportResponse {
  message?: string;
  status?: string;
  report_period?: ReportPeriod;
  summary?: Summary;
}

export interface PayeeReportParams {
  companyId: number;
  report_start_date?: string;
  report_end_date?: string;
}

export interface LineItem {
  id: string;
  payee_name: string;
  payee_type: string;
  amount: number;
  date: string;
  description?: string;
}

export interface PayeeReportResponse {
  message?: string;
  status?: string;
  report_period?: {
    start_date: string;
    end_date: string;
    payroll_runs_count: number;
    line_items_count: number;
  };
  line_items?: LineItem[];
}

export interface PayeeDetails {
  first_name: string;
  last_name: string | null;
  email: string;
  type: string;
  job_title: {
    id: number;
    name: string;
    category: string;
    role_type: string;
    level: string | null;
    agreement_types: string[];
    union_association_id: number | null;
    created_at: string;
    updated_at: string;
  } | null;
  union: string | null;
  department: string | null;
  work_state: string | null;
  residential_state: string | null;
  tax_id: string;
}

export interface PayeeLineItemRaw {
  line_item_id: number;
  payee_details: PayeeDetails;
  net_pay: number;
  wages?: {
    total: number;
    salary: {
      total_salary: number;
      salary_performance: number;
      salary_rehearsal: number;
    };
    salary_adjustments: {
      total: number;
      breakdowns: Breakdown[];
    };
    increments: {
      total: number;
      breakdowns: Breakdown[];
    };
  };
  items?: {
    total: number;
    breakdowns: Breakdown[];
  };
  deductions: {
    total: number;
    breakdowns: Breakdown[];
  };
  additions: {
    total: number;
    breakdowns: Breakdown[];
  };
  reimbursements: {
    total: number;
    breakdowns: Breakdown[];
  };
  taxes: {
    total: number;
    breakdowns: Breakdown[];
  };
  employer_fringe: {
    total: number;
    breakdowns: Breakdown[];
  };
}

export type PayeeLineItem = {
  id: number;
  full_name: string;
  ssn: string | null;
  payee_type: string;
  job_title: string | null;
  department: string | null;
  work_state: string | null;
  residential_state: string | null;
  wages: number;
  gross_salary: number;
  taxes: number;
  raw: PayeeLineItemRaw;
};

export interface SummaryData {
  totalWages: number;
  totalPayees: number;
  totalNetPay: number;
  wagesByType: {
    employees: number;
    loanouts: number;
    vendors: number;
    contractors: number;
    bills: number;
  };
  employeeTaxes: { name: string; amount: number }[];
  unionBenefits: { name: string; amount: number }[];
  additions: { name: string; amount: number }[];
  deductions: { name: string; amount: number }[];
  handlingFees: { name: string; amount: number }[];
  totalEmployeeTaxes: number;
  totalUnionBenefits: number;
  totalAdditions: number;
  totalDeductions: number;
  totalHandlingFees: number;
}

export interface Company {
  name?: string;
}

export interface UnionReportsParams {
  companyId: number;
  report_start_date: string;
  report_end_date: string;
}

export interface UnionReportBreakdown {
  dues_2_5_percent: number;
  health: number;
  pensions_6_percent: number;
  k401_1_percent: number;
  k401_3_percent: number;
  deferral_rate: number;
}

export interface UnionReport {
  week_ending: string;
  check_date: string;
  union_paid: number;
  payroll_id: number;
  union_name: string;
  payee_name: string;
  job_title: string;
  breakdown: UnionReportBreakdown;
}

export interface UnionReportsResponse {
  message?: string;
  status?: string;
  report_period?: {
    start_date: string;
    end_date: string;
    payroll_runs_count: number;
    union_reports_count: number;
  };
  union_reports?: UnionReport[];
}

export interface PayrollRunsParams {
  companyId: number;
  report_start_date: string;
  report_end_date: string;
}

export interface PayrollRun {
  id: number;
  start_date: string;
  end_date: string;
  status: string;
  payroll_type: string;
  created_at: string;
}

export interface PayrollRunsResponse {
  payroll_runs: PayrollRun[];
}
