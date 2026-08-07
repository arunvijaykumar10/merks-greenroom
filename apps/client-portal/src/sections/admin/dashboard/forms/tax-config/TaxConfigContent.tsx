import type { CompanyTaxParameters } from 'src/pages/common/companies/types';

import _ from 'lodash';
import { useMemo } from 'react';
import { useFormContext } from 'react-hook-form';

import { Stack, Alert, Divider, Typography } from '@mui/material';

import { LabelWithIcon } from 'src/components/LabelWithIcon';
import { CustomRHFAutoComplete } from 'src/components/form-fields';
import { RHFCheckbox, RHFTextField, RHFRadioGroup } from 'src/components/hook-form';

import { SKIP_EMPLOYER_CHECKBOXES } from 'src/sections/admin/dashboard/utils/taxParameters';

import { ViewField } from '../components';

interface TaxConfigContentProps {
  taxParams: CompanyTaxParameters[];
  isViewMode?: boolean;
}

export const TaxConfigContent = ({ taxParams, isViewMode = false }: TaxConfigContentProps) => {
  const { watch } = useFormContext();
  const formValues = watch();
  const allowEditing = formValues.allow_editing || false;

  const visibleParams = useMemo(
    () =>
      taxParams.filter((param) => {
        const { depends_on } = param.tax_param_details;

        if (!depends_on) return true;

        const dependentValue = formValues[depends_on.name];
        return depends_on.value_matches.includes(dependentValue);
      }),
    [taxParams, formValues]
  );

  const renderField = (param: CompanyTaxParameters) => {
    const { name, type, label, description, options, valid_formats, can_be_applied_for } =
      param.tax_param_details;
    const appliedForFieldName = `${name}_applied_for`;
    const isAppliedFor = formValues[appliedForFieldName];

    if (SKIP_EMPLOYER_CHECKBOXES.has(appliedForFieldName)) {
      return null;
    }

    if (isViewMode) {
      const getValue = () => {
        if (can_be_applied_for && isAppliedFor) {
          return 'Applied';
        }

        if (isAppliedFor) {
          return 'Not applicable';
        }

        const value = formValues[name];

        if (type === 'select' && options && value) {
          const option = options.find((opt) => opt.value === value);
          return option ? option.label : value;
        }

        return value || 'Not provided';
      };

      return <ViewField label={label} value={getValue()} />;
    }

    const currentValue = formValues[name];
    const hasValue = currentValue !== null && currentValue !== undefined && currentValue !== '';
    const isFieldDisabled = isViewMode || (!allowEditing && hasValue) || name === 'federal_ein';

    return (
      <Stack spacing={2}>
        {can_be_applied_for && !SKIP_EMPLOYER_CHECKBOXES.has(appliedForFieldName) && (
          <RHFCheckbox
            name={appliedForFieldName}
            label={`Applied for ${label}`}
            disabled={isFieldDisabled}
          />
        )}

        {!isAppliedFor && (
          <>
            {(() => {
              if (type === 'select' && options) {
                if (options.length === 2) {
                  return (
                    <Stack spacing={1}>
                      <LabelWithIcon label={label} showIcon={!!description} title={description} />

                      <RHFRadioGroup
                        name={name}
                        label=""
                        disabled={isFieldDisabled}
                        options={_.map(
                          name === 'federal_employer_unemployment_frequency_code'
                            ? _.reverse([...options])
                            : options,
                          (opt) => ({
                            label: opt.label,
                            value: opt.value,
                          })
                        )}
                      />
                    </Stack>
                  );
                }

                return (
                  <CustomRHFAutoComplete
                    name={name}
                    label={label}
                    disabled={isFieldDisabled}
                    options={options}
                    getOptionLabel={(option) => option?.label || option}
                    isOptionEqualToValue={(option, value) => option.value === value}
                  />
                );
              }

              return (
                <RHFTextField
                  name={name}
                  label={label}
                  disabled={isFieldDisabled}
                  placeholder={valid_formats?.[0]?.format}
                />
              );
            })()}
          </>
        )}
      </Stack>
    );
  };

  const renderableParams = useMemo(
    () =>
      visibleParams.filter((param) => {
        const { name } = param.tax_param_details;
        const appliedForFieldName = `${name}_applied_for`;
        return !SKIP_EMPLOYER_CHECKBOXES.has(appliedForFieldName);
      }),
    [visibleParams]
  );

  return (
    <Stack spacing={3}>
      {!isViewMode && (
        <Alert severity="info" sx={{ mb: 2 }}>
          Most companies will not need to make changes to the information below. If you know you
          need to make changes, check the box below to unlock these fields.
        </Alert>
      )}

      {!isViewMode && (
        <RHFCheckbox name="allow_editing" label="I need to make changes to these tax settings" />
      )}

      {renderableParams.map((param, index) => (
        <div key={param.id}>
          {renderField(param)}
          {index < renderableParams.length - 1 && <Divider sx={{ mt: 2 }} />}
        </div>
      ))}

      {renderableParams.length === 0 && (
        <Typography color="text.secondary" textAlign="center">
          No tax parameters available
        </Typography>
      )}
    </Stack>
  );
};
