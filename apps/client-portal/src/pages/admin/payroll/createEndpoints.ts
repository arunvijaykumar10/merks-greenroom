export const getCompanyEndpoint = (companyId?: number): string =>
  companyId ? `/companies/${companyId}` : '/companies';

export const getPayrollRunEndpoint = (payrollRunId?: number): string =>
  payrollRunId ? `/payroll_runs/${payrollRunId}` : '/payroll_runs';

export const getPayrollEmployeeEndpoint = (employeeId?: number): string =>
  employeeId ? `/payroll_employees/${employeeId}` : '/payroll_employees';

export const getPayrollLineItemsEndpoint = (lineItemId?: number): string =>
  lineItemId ? `/payroll_line_items/${lineItemId}` : '/payroll_line_items';

export const getPayrollSalaryAdjustmentEndpoint = (salaryAdjustmentId?: number): string =>
  salaryAdjustmentId
    ? `/payroll_salary_adjustments/${salaryAdjustmentId}`
    : '/payroll_salary_adjustments';

export const getPayrollIncrementEndpoint = (incrementId?: number): string =>
  incrementId ? `/payroll_increments/${incrementId}` : '/payroll_increments';

export const getPayrollAllowanceEndpoint = (allowanceId?: number): string =>
  allowanceId ? `/payroll_allowances/${allowanceId}` : '/payroll_allowances';

export const getPayrollDeductionEndpoint = (deductionId?: number): string =>
  deductionId ? `/payroll_deductions/${deductionId}` : '/payroll_deductions';

export const getPayrollReimbursementEndpoint = (reimbursementId?: number): string =>
  reimbursementId ? `/payroll_reimbursements/${reimbursementId}` : '/payroll_reimbursements';

export const getPayrollThirdPartyEndpoint = (thirdPartyId?: number): string =>
  thirdPartyId ? `/payroll_third_parties/${thirdPartyId}` : '/payroll_third_parties';

export const getOneTimePayeeEndpoint = (payeeId?: number): string =>
  payeeId ? `/payroll_one_time_payees/${payeeId}` : '/payroll_one_time_payees';

export const getThirdPartyEndpoint = (thirdPartyId?: number): string =>
  thirdPartyId ? `/third_parties/${thirdPartyId}` : '/third_parties';

export const getAvailablePayeesEndpoint = (): string => '/available_payees';

export const getEmployeesEndpoint = (): string => '/employees';

export const getBulkEndpoint = (): string => '/bulk';

export const getNewEndpoint = (): string => '/new';
