import type { UseFormReturn } from 'react-hook-form';

import dayjs from 'dayjs';
import { useState, useEffect } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';

import { LoadingButton } from '@mui/lab';
import { Box, Stack, Typography } from '@mui/material';

import { useSelector } from 'src/redux/store';
import { selectCurrentCompanyId } from 'src/redux/slice/selectors';
import { useUpdateMutation, useGetCompanyQuery } from 'src/pages/common/companies/api';

import { Form } from 'src/components/hook-form';
import { FEINField } from 'src/components/form-fields/FEINField';
import { PhoneField } from 'src/components/form-fields/PhoneField';
import { NameField, UseCostCodeField } from 'src/components/form-fields';
import { RHFRadioGroup } from 'src/components/hook-form/rhf-radio-group';
import { RHFAutocomplete } from 'src/components/hook-form/rhf-autocomplete';
import { AddressSection } from 'src/components/form-sections/AddressSection';
import { SegmentedDatePicker } from 'src/components/form-fields/SegmentedDatePicker';

import { ENTITY_TYPES, LLC_TAX_CLASSIFICATION } from 'src/auth/view/constants';

import { generalSettingsValidationSchema } from './validation';
import { handleFormSubmit, getGeneralTabDefaultValues } from './utils';

import type { GeneralFormData, SettingsFormData } from '../types';

function ProductionEndDateField() {
  const startDate = useWatch({ name: 'productionStartDate' });
  const minDate = startDate ? dayjs(startDate) : undefined;

  return (
    <SegmentedDatePicker name="productionEndDate" label="Production End Date" minDate={minDate} />
  );
}

interface GeneralTabProps {
  methods: UseFormReturn<SettingsFormData>;
}

export function GeneralTab({ methods }: Readonly<GeneralTabProps>) {
  const currentCompanyId = useSelector(selectCurrentCompanyId);
  const { data: companyResponse } = useGetCompanyQuery(currentCompanyId, {
    skip: !currentCompanyId,
  });
  const [updateCompany, { isLoading }] = useUpdateMutation();
  const [defaultValues, setDefaultValues] = useState<GeneralFormData | null>(null);

  const generalMethods = useForm<SettingsFormData>({
    resolver: zodResolver(generalSettingsValidationSchema),
    mode: 'onChange',
    defaultValues: {
      has_class_codes: false,
      canBeChanged: 'No',
      productionType: '',
    },
  });

  const { reset } = generalMethods;

  const company = companyResponse?.data?.company;

  useEffect(() => {
    if (company) {
      const newDefaultValues: GeneralFormData = getGeneralTabDefaultValues(company);
      setDefaultValues(newDefaultValues);
      reset({
        productionName: newDefaultValues.productionName,
        productionType: newDefaultValues.productionType,
        llcTaxClassification: newDefaultValues.llcTaxClassification,
        productionStartDate: newDefaultValues.productionStartDate,
        productionEndDate: newDefaultValues.productionEndDate,
        fein: newDefaultValues.fein,
        phonenumber: newDefaultValues.phonenumber,
        has_class_codes: newDefaultValues.has_class_codes,
        canBeChanged: newDefaultValues.canBeChanged,
        contactEmail: '',
        address: {
          address_1: newDefaultValues.address.address_line_1,
          address_2: newDefaultValues.address.address_line_2,
          city: newDefaultValues.address.city,
          state: newDefaultValues.address.state,
          zip_code: newDefaultValues.address.zip_code,
        },
      });
    }
  }, [company, reset]);

  const onFormSubmit = (data: GeneralFormData) => {
    if (!currentCompanyId || !defaultValues) {
      return;
    }

    handleFormSubmit(data, defaultValues, currentCompanyId, updateCompany, () => {});
  };

  const handleButtonClick = generalMethods.handleSubmit((data) => {
    const currentValues: GeneralFormData = {
      productionName: data.productionName || '',
      productionType: data.productionType || '',
      llcTaxClassification: data.llcTaxClassification,
      productionStartDate: data.productionStartDate || null,
      productionEndDate: data.productionEndDate || null,
      fein: data.fein || '',
      phonenumber: data.phonenumber || '',
      has_class_codes: !!data.has_class_codes,
      address: {
        address_line_1: data.address?.address_1 || '',
        address_line_2: data.address?.address_2 || '',
        city: data.address?.city || '',
        state: data.address?.state || '',
        zip_code: data.address?.zip_code || '',
      },
      canBeChanged: data.canBeChanged || 'No',
    };
    onFormSubmit(currentValues);
  });

  const [canBeChanged, setCanBeChanged] = useState<'Yes' | 'No'>('No');

  return (
    <Form methods={generalMethods}>
      <GeneralTabContent
        canBeChanged={canBeChanged}
        setCanBeChanged={setCanBeChanged}
        handleButtonClick={handleButtonClick}
        isLoading={isLoading}
      />
    </Form>
  );
}

function GeneralTabContent({
  canBeChanged,
  setCanBeChanged,
  handleButtonClick,
  isLoading,
}: Readonly<{
  canBeChanged: 'Yes' | 'No';
  setCanBeChanged: (value: 'Yes' | 'No') => void;
  handleButtonClick: (e: React.MouseEvent) => void;
  isLoading: boolean;
}>) {
  const currentCompanyId = useSelector(selectCurrentCompanyId);
  const watchedCanBeChanged = useWatch({ name: 'canBeChanged' });
  const watchedProductionType = useWatch({ name: 'productionType' });

  useEffect(() => {
    if (watchedCanBeChanged) {
      setCanBeChanged(watchedCanBeChanged);
    }
  }, [watchedCanBeChanged, setCanBeChanged]);

  return (
    <Box>
      <Stack spacing={4}>
        <Box>
          <Typography variant="h6" sx={{ mb: 2 }}>
            Company Settings
          </Typography>
          <Stack direction={{ xs: 'column', md: 'row' }} spacing={3}>
            <Stack spacing={3} sx={{ flex: 1 }}>
              <NameField name="productionName" label="Entity Name" required />
            </Stack>
            <Stack spacing={3} sx={{ flex: 1 }}>
              <RHFAutocomplete
                name="productionType"
                label="Entity Type"
                options={ENTITY_TYPES}
                slotProps={{ textField: { required: true } }}
              />
            </Stack>
            {watchedProductionType === 'Limited Liability Company' && (
              <Stack spacing={3} sx={{ flex: 1 }}>
                <RHFAutocomplete
                  name="llcTaxClassification"
                  label="Tax Classification"
                  options={LLC_TAX_CLASSIFICATION.map((item) => item.label)}
                  slotProps={{ textField: { required: true } }}
                />
              </Stack>
            )}
          </Stack>
          <Stack direction={{ xs: 'column', md: 'row' }} spacing={3} sx={{ mt: 3 }}>
            <Stack spacing={3} sx={{ flex: 1 }}>
              <FEINField name="fein" label="FEIN" required companyId={currentCompanyId} />
            </Stack>
            <Stack spacing={3} sx={{ flex: 1 }}>
              <PhoneField name="phonenumber" label="Phone Number" required />
            </Stack>
          </Stack>
          <Stack direction={{ xs: 'column', md: 'row' }} spacing={3} sx={{ mt: 3 }}>
            <Stack spacing={3} sx={{ flex: 1 }}>
              <SegmentedDatePicker
                name="productionStartDate"
                label="Production Start Date"
                disabled
              />
            </Stack>
            <Stack spacing={3} sx={{ flex: 1 }}>
              <ProductionEndDateField />
            </Stack>
          </Stack>
          <UseCostCodeField />
        </Box>

        <Box>
          <Typography variant="h6" gutterBottom>
            Address
          </Typography>
          <RHFRadioGroup
            name="canBeChanged"
            label="Do you want to modify the address details?"
            options={[
              { label: 'Yes', value: 'Yes' },
              { label: 'No', value: 'No' },
            ]}
            row
          />
          {canBeChanged === 'Yes' && (
            <Box sx={{ mt: 2 }}>
              <AddressSection prefix="address" />
            </Box>
          )}
        </Box>

        <Box sx={{ display: 'flex', justifyContent: 'flex-end' }}>
          <LoadingButton
            type="button"
            variant="contained"
            size="large"
            onClick={handleButtonClick}
            loading={isLoading}
          >
            Update
          </LoadingButton>
        </Box>
      </Stack>
    </Box>
  );
}
