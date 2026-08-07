import type { ApiError, CompanyTaxParameters } from 'src/pages/common/companies/types';

import _ from 'lodash';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';

import { Stack } from '@mui/material';
import { LoadingButton } from '@mui/lab';

import { useSelector } from 'src/redux/store';
import { selectCurrentCompanyId } from 'src/redux/slice/selectors';
import { useGetCompanyQuery, useUpdateCompanyTaxMutation } from 'src/pages/common/companies/api';

import { toast } from 'src/components/snackbar';
import { Form } from 'src/components/hook-form';

import {
  HARDCODED_NY_VALUES,
  SKIP_EMPLOYER_CHECKBOXES,
} from 'src/sections/admin/dashboard/utils/taxParameters';

import { TaxConfigContent } from './TaxConfigContent';
import { getTaxConfigDefaultValues } from './defaultValues';
import { createTaxConfigSchema, type TaxConfigFormData } from './validation';

interface TaxConfigFormProps {
  onClose: () => void;
  isViewMode?: boolean;
  onSubmittingChange?: (isSubmitting: boolean) => void;
}

export const TaxConfigForm = ({
  onClose,
  isViewMode = false,
  onSubmittingChange,
}: TaxConfigFormProps) => {
  const currentCompanyId = useSelector(selectCurrentCompanyId);
  const { data: companyData, isLoading } = useGetCompanyQuery(currentCompanyId, {
    skip: !currentCompanyId,
  });

  const company = companyData?.data?.company;
  const taxParams = _.sortBy(company?.company_tax_parameters, 'id') || [];

  const methods = useForm<TaxConfigFormData>({
    resolver: zodResolver(createTaxConfigSchema(taxParams)),
    defaultValues: getTaxConfigDefaultValues(company),
    mode: 'onChange',
  });

  const {
    handleSubmit,
    formState: { isSubmitting },
    setError,
  } = methods;

  const [updateCompanyTax] = useUpdateCompanyTaxMutation();

  const onSubmit = async (data: TaxConfigFormData) => {
    onSubmittingChange?.(true);
    try {
      const { ...taxData } = data;

      const values = taxParams.map((param: CompanyTaxParameters) => {
        const { name, can_be_applied_for } = param.tax_param_details;
        const appliedForFieldName = `${name}_applied_for`;

        let appliedFor = false;
        if (SKIP_EMPLOYER_CHECKBOXES.has(appliedForFieldName)) {
          try {
            const existingValue = JSON.parse(param.tax_param_value);
            appliedFor = existingValue.applied_for || false;
          } catch {
            appliedFor = false;
          }
        } else {
          appliedFor = can_be_applied_for ? Boolean(taxData[appliedForFieldName]) : false;
        }

        return {
          id: param.ext_api_id,
          applied_for: appliedFor,
          value: appliedFor ? null : HARDCODED_NY_VALUES[name] || taxData[name] || '',
        };
      });

      const taxPayload = _.filter(values, (value) => value.value !== '');

      await updateCompanyTax({
        companyId: currentCompanyId,
        values: taxPayload,
      }).unwrap();

      toast.success('Tax configuration updated successfully');
      onSubmittingChange?.(false);
      onClose();
    } catch (error) {
      const apiError = error as { data?: ApiError };

      const inputErrors = _.get(apiError, 'data.details.error.input_errors');

      if (_.size(inputErrors)) {
        _.forEach(inputErrors, ({ message, field_path }) => {
          const payloadIndex = _.head(field_path);
          const fieldName = _.get(taxParams, `[${payloadIndex}].tax_param_details.name`);

          if (fieldName) {
            setError(fieldName, { message });
          }
        });
        toast.error('Please correct the required fields and try again.');
        onSubmittingChange?.(false);
      } else {
        const errorMessage =
          _.get(apiError, 'data.message') ||
          _.head(_.get(apiError, 'data.errors')) ||
          'Failed to update tax configuration';
        toast.error(errorMessage);
        onSubmittingChange?.(false);
      }
    }
  };

  if (isLoading) return null;

  return (
    <Form methods={methods} onSubmit={handleSubmit(onSubmit)}>
      <Stack spacing={3} sx={{ flex: 1 }}>
        <TaxConfigContent taxParams={taxParams} isViewMode={isViewMode} />

        {!isViewMode && (
          <Stack sx={{ mt: 'auto' }}>
            <LoadingButton type="submit" color="primary" variant="contained" loading={isSubmitting}>
              Save
            </LoadingButton>
          </Stack>
        )}
      </Stack>
    </Form>
  );
};
