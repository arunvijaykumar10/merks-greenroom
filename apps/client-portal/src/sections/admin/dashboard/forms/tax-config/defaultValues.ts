import type { Company, TaxParamValue } from 'src/pages/common/companies/types';

import _ from 'lodash';

import {
  HARDCODED_NY_VALUES,
  SKIP_EMPLOYER_CHECKBOXES,
} from 'src/sections/admin/dashboard/utils/taxParameters';

export const getTaxConfigDefaultValues = (company?: Company) => {
  const taxParams = company?.company_tax_parameters || [];

  const defaultValues: Record<string, string | boolean> = {
    allow_editing: false,
  };

  _.map(taxParams, (param) => {
    const paramName = param.tax_param_details.name;
    let value = '';
    let appliedFor = false;

    try {
      const parsedValue: TaxParamValue = JSON.parse(param.tax_param_value);
      if (paramName === 'federal_employer_unemployment_frequency_code') {
        value =
          parsedValue.value ||
          _.find(param.tax_param_details.options, (opt) => opt.value === 'Q')?.value ||
          '';
      } else {
        value = parsedValue.value || param.tax_param_details.default_value || '';
      }
      appliedFor = parsedValue.applied_for || false;
    } catch {
      // Fallback for old format or invalid JSON
      value = param.tax_param_details.default_value || '';
    }

    // Set company FEIN for federal_ein field
    if (paramName === 'federal_ein' && company?.fein) {
      defaultValues[paramName] = company.fein;
    } else if (HARDCODED_NY_VALUES[paramName]) {
      // Set hardcoded values for NY tax parameters
      defaultValues[paramName] = HARDCODED_NY_VALUES[paramName];
    } else {
      defaultValues[paramName] = value || '';
    }

    if (param.tax_param_details.can_be_applied_for) {
      const appliedForFieldName = `${paramName}_applied_for`;

      if (!SKIP_EMPLOYER_CHECKBOXES.has(appliedForFieldName)) {
        defaultValues[appliedForFieldName] = appliedFor;
      }
    }

    return param;
  });

  return defaultValues;
};
