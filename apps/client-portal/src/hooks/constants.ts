export const STEP_KEYS = ['employees', 'vendors', 'review', 'success'] as const;

export const STEP_LABELS = [
  'Employees & Loanouts',
  'Vendors & Contractors',
  'Payroll Summary',
  'Submit Payroll',
] as const;

export const STEP_MAP = { employees: 0, vendors: 1, review: 2, success: 3 } as const;

export type StepKey = (typeof STEP_KEYS)[number];
