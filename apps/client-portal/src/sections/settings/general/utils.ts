import type { useUpdateMutation } from 'src/pages/common/companies/api';
import type { Company, UpdateCompanyParams } from 'src/pages/common/companies/types';

import _ from 'lodash';
import dayjs from 'dayjs';

import { getFormChanges } from 'src/utils/form/getFormChanges';

import { toast } from 'src/components/snackbar';

import { LLC_TAX_CLASSIFICATION } from 'src/auth/view/constants';

import type { GeneralFormData, SettingsFormData } from '../types';

export const getGeneralTabDefaultValues = (company?: Company) => {
  const currentAddress = _.find(company?.addresses, (address) => address.active_until === null);

  // Map backend value to frontend label for LLC tax classification
  const getLlcTaxClassificationLabel = (value?: string) => {
    if (!value) return undefined;
    const classification = LLC_TAX_CLASSIFICATION.find((item) => item.value === value);
    return classification?.label || value;
  };

  return {
    productionName: company?.name || '',
    productionType: company?.company_type || '',
    llcTaxClassification: getLlcTaxClassificationLabel(company?.company_sub_type || undefined),
    productionStartDate: company?.created_at ? dayjs(company.created_at.split('T')[0]) : null,
    productionEndDate: company?.production_end_date ? dayjs(company.production_end_date) : null,
    fein: company?.fein || '',
    phonenumber: company?.phone || '',
    has_class_codes: !!company?.has_class_codes,

    address: {
      address_line_1: currentAddress?.address_line_1 || '',
      address_line_2: currentAddress?.address_line_2 || '',
      city: currentAddress?.city || '',
      state: currentAddress?.state || '',
      zip_code: currentAddress?.zip_code || '',
    },
    canBeChanged: 'No' as const,
  };
};

export const handleFormSubmit = async (
  data: GeneralFormData,
  defaultValues: GeneralFormData,
  currentCompanyId: number,
  updateCompany: ReturnType<typeof useUpdateMutation>[0],
  onSubmit: (data: SettingsFormData) => void
) => {
  const changedValues = getFormChanges({ defaultValues, formValues: data });

  const companyAttributes = _.omitBy(
    {
      name: changedValues.productionName,
      company_type: changedValues.productionType,
      ...(data.productionType === 'Limited Liability Company' &&
        data.llcTaxClassification && {
          company_sub_type:
            LLC_TAX_CLASSIFICATION.find((item) => item.label === data.llcTaxClassification)
              ?.value || data.llcTaxClassification,
        }),
      production_end_date: changedValues.productionEndDate
        ? dayjs(changedValues.productionEndDate).format('YYYY-MM-DD')
        : undefined,
      fein: changedValues.fein,
      phone: changedValues.phonenumber,
      has_class_codes: changedValues.has_class_codes,
    },
    _.isUndefined
  );

  const companyData: UpdateCompanyParams['company'] = { ...companyAttributes };

  if (data.canBeChanged === 'Yes') {
    const address = _.omitBy(
      {
        address_line_1: changedValues.address?.address_line_1,
        address_line_2: changedValues.address?.address_line_2,
        city: changedValues.address?.city,
        state: changedValues.address?.state,
        zip_code: changedValues.address?.zip_code,
      },
      _.isUndefined
    );

    const hasAddressData = !_.isEmpty(address);
    if (hasAddressData) {
      companyData.addresses_attributes = [
        {
          ...address,
          address_type: 'primary',
          active_from: new Date().toISOString(),
        },
      ];
    }
  }

  try {
    await updateCompany({ companyId: currentCompanyId, company: companyData }).unwrap();
    toast.success('Company updated successfully');
    onSubmit({
      ...data,
      contactEmail: '',
      address: {
        address_1: data.address.address_line_1,
        address_2: data.address.address_line_2,
        city: data.address.city,
        state: data.address.state,
        zip_code: data.address.zip_code,
      },
    });
  } catch (error) {
    console.error('Update failed:', error);
    toast.error('Failed to update company');
  }
};
