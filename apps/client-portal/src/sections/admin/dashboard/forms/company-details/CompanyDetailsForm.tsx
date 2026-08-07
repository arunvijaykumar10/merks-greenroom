import type { Company, ApiError, UpdateCompanyParams } from 'src/pages/common/companies/types';

import _ from 'lodash';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';

import { Stack } from '@mui/material';
import LoadingButton from '@mui/lab/LoadingButton';

import { getFormChanges } from 'src/utils/form/getFormChanges';

import { useCompany } from 'src/hooks';
import { useSelector } from 'src/redux/store';
import { selectCurrentCompanyId } from 'src/redux/slice/selectors';
import {
  useCreateMutation,
  useUpdateMutation,
  useCreatePayrollConfigMutation,
  useUpdatePayrollConfigMutation,
} from 'src/pages/common/companies/api';

import { toast } from 'src/components/snackbar';
import { Form } from 'src/components/hook-form';

import { useAuthContext } from 'src/auth/hooks';

import { createCompanyDetailsSchema } from './validation';
import { CompanyDetailsContent } from './CompanyDetailsContent';
import { getCompanyDetailsDefaultValues } from './defaultValues';

import type { CompanyDetailsFormData } from './validation';

interface CompanyDetailsFormProps {
  onClose: () => void;
  isViewMode: boolean;
  onSubmittingChange?: (isSubmitting: boolean) => void;
}

export const CompanyDetailsForm = ({
  onClose,
  isViewMode,
  onSubmittingChange,
}: CompanyDetailsFormProps) => {
  const { switchCompany, currentCompany } = useAuthContext();
  const currentCompanyId = useSelector(selectCurrentCompanyId);
  const { company } = useCompany(currentCompanyId);
  const [createCompany, { isLoading: isCreatingCompany }] = useCreateMutation();
  const [updateCompany, { isLoading: isUpdating }] = useUpdateMutation();
  const [createPayrollConfig, { isLoading: isCreating }] = useCreatePayrollConfigMutation();
  const [updatePayrollConfig, { isLoading: isUpdatingPayroll }] = useUpdatePayrollConfigMutation();

  const isCreatingNewCompany = _.toString(currentCompany?.id) === 'add-new-company';

  const defaultValues = getCompanyDetailsDefaultValues(company);

  const formMethods = useForm({
    defaultValues,
    resolver: zodResolver(createCompanyDetailsSchema(isCreatingNewCompany)),
    mode: 'onChange',
  });

  const { handleSubmit } = formMethods;

  const transformAddress = (addressData?: Partial<CompanyDetailsFormData['address']>) =>
    addressData
      ? _.omitBy(
          {
            address_line_1: addressData?.address_1,
            address_line_2: addressData?.address_2,
            city: addressData?.city,
            state: addressData?.state,
            zip_code: addressData?.zip_code,
            address_type: 'primary',
            active_from: new Date().toISOString(),
          },
          _.isUndefined
        )
      : null;

  const transformPayrollConfig = (
    payrollData?: Partial<CompanyDetailsFormData['payroll_config']>
  ) =>
    payrollData
      ? _.omitBy(
          {
            frequency: payrollData?.pay_frequency,
            period: payrollData?.pay_period,
            start_date: payrollData?.pay_schedule_start_date,
          },
          _.isUndefined
        )
      : null;

  const updateCompanyData = async (
    companyAttributes: Partial<Company>,
    address: Partial<Company['addresses'][0]> | null
  ) => {
    const companyData: UpdateCompanyParams['company'] = { ...companyAttributes };
    if (!_.isEmpty(address)) {
      companyData.addresses_attributes = [
        { ...address, address_type: 'primary', active_from: new Date().toISOString() },
      ];
    }

    return await updateCompany({
      companyId: currentCompanyId,
      company: companyData,
    });
  };

  const updatePayrollData = async (payrollConfig: Partial<Company['payroll_config']>) => {
    if (company?.payroll_config?.id) {
      return await updatePayrollConfig({
        companyId: currentCompanyId,
        payroll_config: payrollConfig,
      });
    } else {
      return await createPayrollConfig({
        companyId: currentCompanyId,
        payroll_config: payrollConfig,
      });
    }
  };

  const createNewCompany = async (changedValues: Partial<CompanyDetailsFormData>) => {
    const address = transformAddress(changedValues?.address);

    const companyData = _.omitBy(
      {
        name: changedValues.entity_name,
        company_type: changedValues.entity_type,
        ...(changedValues.entity_type === 'Limited Liability Company' && {
          company_sub_type:
            typeof changedValues.entity_sub_type === 'object'
              ? changedValues.entity_sub_type?.value
              : changedValues.entity_sub_type,
        }),
        fein: changedValues.fein,
        has_class_codes: changedValues.has_class_codes,
        phone: changedValues.phone_number,
        role: {
          id: typeof changedValues.role === 'object' ? changedValues?.role?.id : changedValues.role,
        },
        ...(address && { addresses_attributes: [address] }),
      },
      _.isUndefined
    );

    const companyResult = await createCompany(companyData);
    if (companyResult.error) {
      const errorData = companyResult.error as {
        data?: { error?: string; errors?: string[]; message?: string };
      };
      const errorMessage =
        errorData?.data?.error ||
        errorData?.data?.errors?.[0] ||
        errorData?.data?.message ||
        'Company creation failed';
      toast.error(errorMessage);
      return;
    }

    const newCompanyId = companyResult.data.data.company.id;

    if (changedValues.payroll_config) {
      const payrollConfig = transformPayrollConfig(changedValues.payroll_config);
      if (!_.isEmpty(payrollConfig)) {
        const payrollResult = await createPayrollConfig({
          companyId: newCompanyId,
          payroll_config: payrollConfig,
        });
        if (payrollResult.error) {
          const errorData = payrollResult.error as { data?: ApiError };
          const errorMessage =
            errorData?.data?.errors?.[0] ||
            errorData?.data?.message ||
            'Payroll config creation failed';
          toast.error(errorMessage);
        }
      }
    }

    await switchCompany?.(newCompanyId, true);
  };

  const handleError = (error: unknown, defaultMessage: string) => {
    const errorMessage = error instanceof Error ? error.message : defaultMessage;
    toast.error(errorMessage);
  };

  const handleApiError = (result: { error?: unknown }, defaultMessage: string) => {
    const error = result.error as {
      data?: { error?: string; errors?: string[]; message?: string };
    };
    const errorMessage =
      error?.data?.error || error?.data?.errors?.[0] || error?.data?.message || defaultMessage;
    toast.error(errorMessage);
  };

  const updateCompanyAndAddress = async (changedValues: Partial<CompanyDetailsFormData>) => {
    const companyAttributes = _.omitBy(
      {
        name: changedValues.entity_name,
        company_type: changedValues.entity_type,
        ...((changedValues.entity_type === 'Limited Liability Company' ||
          company?.company_type === 'Limited Liability Company') && {
          company_sub_type:
            typeof changedValues.entity_sub_type === 'object'
              ? changedValues.entity_sub_type?.value
              : changedValues.entity_sub_type,
        }),
        fein: changedValues.fein,
        has_class_codes: changedValues.has_class_codes,
        phone: changedValues.phone_number,
      },
      _.isUndefined
    );
    const address = transformAddress(changedValues?.address);

    if (_.isEmpty(companyAttributes) && _.isEmpty(address)) return true;

    try {
      const result = await updateCompanyData(companyAttributes, address);
      if (result?.error) {
        handleApiError(result, 'Company update failed');
        return false;
      }
      return true;
    } catch (error) {
      handleError(error, 'Company update failed');
      return false;
    }
  };

  const updatePayrollConfiguration = async (changedValues: Partial<CompanyDetailsFormData>) => {
    const payrollConfig = transformPayrollConfig(changedValues?.payroll_config);
    if (_.isEmpty(payrollConfig)) return true;

    try {
      const result = await updatePayrollData(payrollConfig);
      if (result?.error) {
        handleApiError(result, 'Payroll config update failed');
        return false;
      }
      return true;
    } catch (error) {
      handleError(error, 'Payroll config update failed');
      return false;
    }
  };

  const onSubmit = async (data: CompanyDetailsFormData) => {
    onSubmittingChange?.(true);
    const normalizedData = {
      ...data,
      entity_name: data.entity_name || '',
      entity_type: data.entity_type || '',
      entity_sub_type: data.entity_sub_type || '',
      has_class_codes: !!data.has_class_codes,
      role: typeof data.role === 'object' ? data.role?.value?.toString() || '' : data.role || '',
      fein: data.fein || '',
      phone_number: String(data.phone_number || ''),
      address: {
        address_1: data.address?.address_1 || '',
        address_2: data.address?.address_2 || '',
        city: data.address?.city || '',
        state: data.address?.state || '',
        zip_code: String(data.address?.zip_code || ''),
      },
      payroll_config: {
        pay_frequency: data.payroll_config?.pay_frequency || '',
        pay_period: data.payroll_config?.pay_period || '',
        pay_schedule_start_date: data.payroll_config?.pay_schedule_start_date || null,
      },
    };
    const changedValues = getFormChanges({ defaultValues, formValues: normalizedData });

    if (_.isEmpty(changedValues)) {
      onSubmittingChange?.(false);
      onClose();
      return;
    }

    if (isCreatingNewCompany) {
      try {
        await createNewCompany(changedValues);
        onSubmittingChange?.(false);
      } catch (error) {
        onSubmittingChange?.(false);
        handleError(error, 'Operation failed');
      }
      return;
    }

    const companySuccess = await updateCompanyAndAddress(changedValues);
    if (!companySuccess) {
      onSubmittingChange?.(false);
      return;
    }

    const payrollSuccess = await updatePayrollConfiguration(changedValues);
    if (!payrollSuccess) {
      onSubmittingChange?.(false);
      return;
    }
    if (companySuccess && payrollSuccess) {
      onSubmittingChange?.(false);
      onClose();
    }
  };

  return (
    <Form
      methods={formMethods}
      onSubmit={handleSubmit(onSubmit)}
      disabled={isCreatingCompany || isUpdating || isCreating || isUpdatingPayroll}
    >
      <Stack spacing={2}>
        <CompanyDetailsContent isViewMode={isViewMode} />
        {!isViewMode && (
          <Stack sx={{ mt: 'auto' }}>
            <LoadingButton
              type="submit"
              variant="contained"
              color="primary"
              fullWidth
              loading={isCreatingCompany || isUpdating || isCreating || isUpdatingPayroll}
            >
              {isCreatingNewCompany ? 'Register' : 'Save'}
            </LoadingButton>
          </Stack>
        )}
      </Stack>
    </Form>
  );
};
