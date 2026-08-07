import type { z } from 'zod';
import type {
  Payee,
  PayeeTaxFormParameter,
  PayeeJurisdictionTaxProfile,
} from 'src/pages/admin/payees/types';

import _ from 'lodash';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useMemo, useState, forwardRef, useCallback, useImperativeHandle } from 'react';

import { Box, Typography } from '@mui/material';

import { fCurrency } from 'src/utils/format-number';

import { useCreatePayeeTaxProfilesMutation } from 'src/pages/admin/payees/api';

import { toast } from 'src/components/snackbar';
import { AmountField, CustomRHFAutoComplete } from 'src/components/form-fields';
import { Form, RHFCheckbox, RHFTextField, RHFRadioGroup } from 'src/components/hook-form';

import { SectionLayout } from '../shared/SectionLayout';
import { getTaxJurisdictionDefaultValues } from '../../../utils/defaultValues/taxJurisdictionDefaultValues';
import {
  buildTaxJurisdictionSchema,
  getRequiredSchemaForTaxFields,
} from '../../../utils/schemas/taxJurisdictionSchema';

import type { TabSectionRef } from '../shared/types';

const isFieldVisibleInForm = (
  field: PayeeTaxFormParameter,
  formValues: Record<string, any>
): boolean => {
  if (!field.depends_on) return true;
  const dependencyValue = formValues[field.depends_on.name];
  const actualValue =
    typeof dependencyValue === 'object' && dependencyValue !== null && 'value' in dependencyValue
      ? (dependencyValue as { value: string | number }).value
      : dependencyValue;
  return String(actualValue) === String(field.depends_on.value_matches);
};

const isFieldVisibleInView = (
  field: PayeeTaxFormParameter,
  formData: PayeeJurisdictionTaxProfile['form_data']
): boolean => {
  if (!field.depends_on) return true;
  const dependencyValue = _.find(formData, { name: field.depends_on.name })?.value;

  return String(dependencyValue) === String(field.depends_on.value_matches);
};

interface TaxJurisdictionSectionProps {
  payeeId?: number;
  jurisdiction: string;
  jurisdictionTaxProfile: PayeeJurisdictionTaxProfile;
  PayeeDetails?: Payee;
}

type TaxFormData = z.infer<ReturnType<typeof buildTaxJurisdictionSchema>>;

export const TaxJurisdictionSection = forwardRef<TabSectionRef, TaxJurisdictionSectionProps>(
  ({ jurisdiction, jurisdictionTaxProfile, payeeId, PayeeDetails }, ref) => {
    const [isEditingSection, setIsEditingSection] = useState(
      _.isEmpty(jurisdictionTaxProfile.form_data)
    );
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [createPayeeTaxProfiles] = useCreatePayeeTaxProfilesMutation();

    const requiredFields = useMemo(
      () => jurisdictionTaxProfile.form_parameters.filter((field) => field.required),
      [jurisdictionTaxProfile.form_parameters]
    );

    const schema = useMemo(() => {
      const baseSchema = buildTaxJurisdictionSchema(jurisdictionTaxProfile.form_parameters);
      return getRequiredSchemaForTaxFields({ schema: baseSchema, requiredFields });
    }, [jurisdictionTaxProfile.form_parameters, requiredFields]);
    const defaultValues = useMemo(
      () =>
        getTaxJurisdictionDefaultValues({
          taxProfile: jurisdictionTaxProfile,
          userProfile: PayeeDetails?.user_profile,
          businessProfile: PayeeDetails?.business_profile,
        }),
      [jurisdictionTaxProfile, PayeeDetails?.user_profile, PayeeDetails?.business_profile]
    );

    const methods = useForm<TaxFormData>({
      resolver: zodResolver(schema),
      defaultValues,
    });

    const { watch, handleSubmit } = methods;
    const formValues = watch();

    useImperativeHandle(ref, () => ({
      validate: async () => await methods.trigger(),
      submit: async (targetPayeeId?: number) => {
        await handleSubmit(onSubmit)();
      },
      isEditing: () => isEditingSection,
    }));

    const handleToggleEdit = useCallback(() => {
      setIsEditingSection(!isEditingSection);
    }, [isEditingSection]);

    const onSubmit = useCallback(
      async (data: TaxFormData) => {
        setIsSubmitting(true);
        try {
          await createPayeeTaxProfiles({
            taxProfileId: data.id as number,
            taxFormData: _.chain(data)
              .omit(['id'])
              .pickBy((value) => {
                const finalValue = _.isObject(value) && _.has(value, 'value') ? value.value : value;
                return !_.isEmpty(_.toString(finalValue));
              })
              .map((value, name) => {
                const extractedValue =
                  _.isObject(value) && _.has(value, 'value') ? value.value : value;
                return {
                  name,
                  value: _.toString(extractedValue),
                };
              })
              .value(),
          }).unwrap();

          setIsEditingSection(false);
        } catch (error) {
          console.error('Failed to save tax information:', error);
          toast.error('Failed to save tax information');
        } finally {
          setIsSubmitting(false);
        }
      },
      [createPayeeTaxProfiles]
    );

    const handleSave = useCallback(() => handleSubmit(onSubmit)(), [handleSubmit, onSubmit]);

    const handleCancel = useCallback(() => {
      setIsEditingSection(false);
      methods.reset(defaultValues);
    }, [methods, defaultValues]);

    const renderViewMode = () => (
      <Box
        sx={{
          display: 'grid',
          gridTemplateColumns: 'repeat(2, 1fr)',
          gap: 3,
        }}
      >
        {_.map(jurisdictionTaxProfile.form_parameters, (field) => {
          const isVisible = isFieldVisibleInView(field, jurisdictionTaxProfile.form_data);
          if (!isVisible) return null;

          const formDataItem = _.find(jurisdictionTaxProfile.form_data, { name: field.name });
          const value = formDataItem?.value || '';
          let displayValue: string | number = value;

          if (field.type === 'select' && field.options) {
            const option = _.find(field.options, (opt) => opt.value === value);
            displayValue = option?.label || value;
          } else if (field.type === 'checkbox') {
            displayValue = value ? 'Yes' : 'No';
          } else if (field.type === 'currency') {
            displayValue = value ? fCurrency(value) : '';
          }

          return (
            <Box key={field.name}>
              <Typography variant="body2" color="text.secondary" sx={{ mb: 0.5 }}>
                {field.label}
              </Typography>
              <Typography variant="body1">{displayValue || 'Not provided'}</Typography>
            </Box>
          );
        })}
      </Box>
    );

    const createFieldElement = (
      field: PayeeTaxFormParameter,
      isVisible: boolean,
      isDisabled: boolean
    ) => {
      if (!isVisible) return null;

      const fieldKey = field.name;
      const labelText = field.required ? `${field.label} *` : field.label;
      const commonProps = {
        name: fieldKey,
        label: labelText,
        disabled: isDisabled,
      };

      switch (field.type) {
        case 'select':
          if (field.options?.length === 2) {
            return (
              <Box key={fieldKey} className="radio-field">
                <RHFRadioGroup
                  name={fieldKey}
                  label={labelText}
                  options={field.options.map((opt) => ({
                    label: opt.label,
                    value: String(opt.value),
                  }))}
                  row
                  slotProps={{ wrapper: { disabled: isDisabled } }}
                />
              </Box>
            );
          }
          return (
            <CustomRHFAutoComplete
              key={fieldKey}
              name={fieldKey}
              label={labelText}
              options={field.options || []}
              disabled={isDisabled}
            />
          );
        case 'checkbox':
          return (
            <RHFCheckbox key={fieldKey} name={fieldKey} label={field.label} disabled={isDisabled} />
          );
        case 'currency':
          return (
            <AmountField key={fieldKey} name={fieldKey} label={labelText} disabled={isDisabled} />
          );
        default:
          return <RHFTextField key={fieldKey} {...commonProps} />;
      }
    };

    const wrapFieldElement = (field: PayeeTaxFormParameter, fieldElement: React.ReactNode) => {
      if (!fieldElement) return null;

      if (field.type === 'checkbox') {
        return (
          <Box key={field.name} className="checkbox-field">
            {fieldElement}
          </Box>
        );
      }

      if (field.type === 'select' && _.size(field.options) === 2) {
        return (
          <Box key={field.name} className="radio-field">
            {fieldElement}
          </Box>
        );
      }

      return fieldElement;
    };

    const renderEditMode = () => (
      <Box
        sx={{
          display: 'grid',
          gridTemplateColumns: 'repeat(2, 1fr)',
          gap: 3,
          '& .checkbox-field': {
            gridColumn: '1 / -1',
          },
          '& .radio-field': {
            gridColumn: 'span 2',
          },
        }}
      >
        {_.map(jurisdictionTaxProfile.form_parameters, (field) => {
          const isVisible = isFieldVisibleInForm(field, formValues);
          const isDisabled =
            !isEditingSection ||
            field.name === 'taxpayer_id_number_type' ||
            (field.name === 'ssn' && !!PayeeDetails?.user_profile?.ssn) ||
            (field.name === 'federal_ein' && !!PayeeDetails?.business_profile?.fein);

          const fieldElement = createFieldElement(field, isVisible, isDisabled);
          return wrapFieldElement(field, fieldElement);
        })}
      </Box>
    );

    return (
      <Form methods={methods}>
        <SectionLayout
          title={`${jurisdiction} Tax Information`}
          isEditing={isEditingSection}
          isSubmitting={isSubmitting}
          payeeId={payeeId}
          onToggleEdit={handleToggleEdit}
          onSave={handleSave}
          onCancel={handleCancel}
        >
          {isEditingSection ? renderEditMode() : renderViewMode()}
        </SectionLayout>
      </Form>
    );
  }
);
