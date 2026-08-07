import _ from 'lodash';
import dayjs from 'dayjs';
import { useMemo } from 'react';
import { useFormContext } from 'react-hook-form';

import { validatePhoneNumberInput } from 'src/utils/form-validations';

import { RHFAutocomplete } from 'src/components/hook-form';
import { AddressSection } from 'src/components/form-sections';
import { PayrollConfigSection } from 'src/components/form-sections/PayrollConfigSection';
import {
  FEINField,
  NameField,
  PhoneField,
  AdminRolesField,
  UseCostCodeField,
} from 'src/components/form-fields';

import { useAuthContext } from 'src/auth/hooks';
import { ENTITY_TYPES, LLC_TAX_CLASSIFICATION } from 'src/auth/view/constants';

import { ViewField } from '../components';

interface CompanyDetailsContentProps {
  isViewMode: boolean;
}

export const CompanyDetailsContent = ({ isViewMode }: CompanyDetailsContentProps) => {
  const { currentCompany } = useAuthContext();
  const { watch } = useFormContext();
  const companyType = watch('entity_type');
  const isNewCompany = useMemo(
    () => _.toString(currentCompany?.id) === 'add-new-company',
    [currentCompany]
  );
  const isLLC = isViewMode
    ? currentCompany?.company_type === 'Limited Liability Company'
    : companyType === 'Limited Liability Company';

  if (!currentCompany) return null;

  if (isViewMode) {
    const { name, company_type, company_sub_type, fein, phone, has_class_codes } = currentCompany;
    const address = _.find(currentCompany.addresses, { address_type: 'primary' });
    const payroll_config = currentCompany.payroll_config;
    return (
      <>
        <ViewField label="Entity Name" value={name} />
        <ViewField label="Entity Type" value={company_type} />
        {isLLC && company_sub_type && (
          <ViewField label="LLC tax classification" value={_.startCase(company_sub_type)} />
        )}
        <ViewField label="FEIN" value={fein} />
        <ViewField label="Address Line 1" value={address?.address_line_1} />
        <ViewField label="Address Line 2" value={address?.address_line_2} />
        <ViewField label="City" value={address?.state} />
        <ViewField label="State" value={address?.state} />
        <ViewField label="Zip Code" value={address?.zip_code} />
        <ViewField label="Phone Number" value={validatePhoneNumberInput(phone)} />
        <ViewField label="Pay Frequency" value={_.startCase(payroll_config?.frequency)} />
        <ViewField label="Pay Period" value={payroll_config?.period} />
        <ViewField
          label="Project Start Date"
          value={
            payroll_config?.start_date ? dayjs(payroll_config.start_date).format('MM/DD/YYYY') : ''
          }
        />
        <ViewField
          label="Do you want to use cost codes & classes?"
          value={has_class_codes ? 'Yes' : 'No'}
        />
      </>
    );
  }

  return (
    <>
      <NameField name="entity_name" label="Entity Name *" disabled={!isNewCompany} allowDigits />
      <RHFAutocomplete options={ENTITY_TYPES} name="entity_type" label="Entity Type *" />
      {isLLC && (
        <RHFAutocomplete
          options={LLC_TAX_CLASSIFICATION}
          name="entity_sub_type"
          label="LLC tax classification *"
        />
      )}
      {isNewCompany && <AdminRolesField name="role" label="Role/Title" />}
      <FEINField
        name="fein"
        label="FEIN"
        companyId={
          currentCompany?.id === 'add-new-company' ? undefined : Number(currentCompany?.id)
        }
        skipFeinExistenceCheck
      />
      <AddressSection prefix="address" isStateDropDown isRequired />
      <PhoneField name="phone_number" label="Phone Number" />
      <PayrollConfigSection />
      <UseCostCodeField />
    </>
  );
};
