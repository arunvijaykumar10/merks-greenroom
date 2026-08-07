import _ from 'lodash';
import { useMemo } from 'react';

import { useSelector } from 'src/redux/store';
import { selectCurrentCompanyId } from 'src/redux/slice/selectors';
import { useGetCompanyCostCodesQuery } from 'src/pages/common/companies/api';

import { CustomRHFAutoComplete } from './CustomRHFAutoComplete';

import type { RHFAutocompleteProps } from '../hook-form';

interface CostCodeFieldProps extends Omit<RHFAutocompleteProps, 'options'> {
  excludedCodes?: string[];
}

export const CostCodeField = ({ excludedCodes, ...props }: CostCodeFieldProps) => {
  const currentCompanyId = useSelector(selectCurrentCompanyId);
  const { data: costCodesResponse } = useGetCompanyCostCodesQuery(currentCompanyId, {
    skip: !currentCompanyId,
  });

  const allCostCodeOptions = useMemo(
    () =>
      _.chain(costCodesResponse?.data)
        .map((code) => ({
          id: code.id,
          label: `${code.code_number} - ${code.expense_name}`,
          value: code.code_number,
          description: code.expense_name,
        }))
        .value() || [],
    [costCodesResponse]
  );

  const costCodeOptions = useMemo(
    () =>
      _.chain(costCodesResponse?.data)
        .filter((code) => !_.includes(excludedCodes, code.code_number))
        .map((code) => ({
          id: code.id,
          label: `${code.code_number} - ${code.expense_name}`,
          value: code.code_number,
          description: code.expense_name,
        }))
        .value() || [],
    [costCodesResponse, excludedCodes]
  );

  return (
    <CustomRHFAutoComplete options={costCodeOptions} originalOpts={allCostCodeOptions} {...props} />
  );
};
