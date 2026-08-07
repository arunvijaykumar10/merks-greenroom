export const SKIP_EMPLOYER_CHECKBOXES = new Set([
  'new_york_employee_withholding_ein_applied_for',
  'new_york_employee_withholding_eft_debit_pin_applied_for',
  'new_york-metropolitan_commuter_transportation_mobility_tax_ein_applied_for',
]);

export const HARDCODED_NY_VALUES: Record<string, string> = {
  new_york_employee_withholding_ein: '651131212',
  new_york_employee_withholding_eft_debit_pin: '88445444544554',
  'new_york-metropolitan_commuter_transportation_mobility_tax_ein': '486585525',
};

export const EXCLUDED_TAX_FIELDS = new Set([
  'new_york_employee_withholding_ein',
  'new_york_employee_withholding_eft_debit_pin',
  'new_york-metropolitan_commuter_transportation_mobility_tax_ein',
  'files_943',
  'files_941',
]);
