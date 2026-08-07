import type {
  PayeeTaxProfiles,
  PayeeTaxDependsOn,
  PayeeTaxFormParameter,
} from 'src/pages/admin/payees/types';

import _ from 'lodash';

import { Box, Tooltip, Typography, IconButton } from '@mui/material';

import { Iconify } from 'src/components/iconify';
import { AmountField, CustomRHFAutoComplete } from 'src/components/form-fields';
import { RHFCheckbox, RHFTextField, RHFRadioGroup } from 'src/components/hook-form';

export interface FormField {
  profileId: number;
  jurisdiction: string;
  name: string;
  type: PayeeTaxFormParameter['type'];
  label: string;
  value: string | number | null;
  options: Array<{ label: string; value: string | number }> | null;
  required: boolean;
  depends_on: PayeeTaxDependsOn | null;
  description: string;
}

export const isFieldVisible = (field: FormField, formValues: Record<string, any>): boolean => {
  if (!field.depends_on) return true;

  const jurisdictionKey = _.snakeCase(field.jurisdiction);
  const taxProfiles = (formValues['tax_profiles'] as Record<string, any>) || {};
  const jurisdictionData = (taxProfiles[jurisdictionKey] as Record<string, any>) || {};
  const dependencyValue = jurisdictionData[field.depends_on.name];

  const actualValue =
    typeof dependencyValue === 'object' && dependencyValue !== null && 'value' in dependencyValue
      ? (dependencyValue as { value: string | number }).value
      : dependencyValue;

  return actualValue === field.depends_on.value_matches;
};

export const buildFormFields = (taxProfiles: PayeeTaxProfiles): FormField[] =>
  _.flatMap(taxProfiles, (profile) =>
    _.map(profile.form_parameters, (param) => ({
      profileId: profile.id,
      jurisdiction: profile.jurisdiction,
      name: param.name,
      type: param.type,
      label: param.label,
      value: param.value,
      options: param.options,
      required: param.required,
      depends_on: param.depends_on,
      description: param.description,
    }))
  );

const renderDescriptionTooltip = (description: string) => (
  <Tooltip title={description} arrow placement="top">
    <IconButton
      size="small"
      sx={{
        position: 'absolute',
        right: 8,
        top: '50%',
        transform: 'translateY(-50%)',
        p: 0.25,
        color: 'info.main',
        zIndex: 1,
      }}
    >
      <Iconify icon="eva:info-outline" width={16} />
    </IconButton>
  </Tooltip>
);

export const renderTaxField = (
  field: FormField,
  isVisible: boolean,
  isDisabled: boolean = false,
  showRadioLabel: boolean = false
) => {
  const jurisdictionKey = _.snakeCase(field.jurisdiction);
  const fieldKey = `tax_profiles.${jurisdictionKey}.${field.name}`;

  if (!isVisible) return null;

  const labelText = field.required ? `${field.label} *` : field.label;
  const hasDescription = field.description && field.description.trim() !== '';

  const commonProps = {
    name: fieldKey,
    label: labelText,
    disabled: isDisabled,
  };

  switch (field.type) {
    case 'select':
      if (field.options?.length === 2) {
        const stringOptions = field.options.map((opt) => ({
          label: opt.label,
          value: String(opt.value),
        }));
        return (
          <Box key={fieldKey} ml={1.7}>
            {showRadioLabel && (
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5, mb: 1 }}>
                <Typography variant="body2" sx={{ fontWeight: 500 }}>
                  {labelText}
                </Typography>
                {hasDescription && (
                  <Tooltip title={field.description} arrow placement="top">
                    <IconButton size="small" sx={{ p: 0.25, color: 'info.main' }}>
                      <Iconify icon="eva:info-outline" width={16} />
                    </IconButton>
                  </Tooltip>
                )}
              </Box>
            )}
            <RHFRadioGroup
              name={fieldKey}
              label=""
              options={stringOptions}
              row
              slotProps={{
                wrapper: { disabled: isDisabled },
              }}
            />
          </Box>
        );
      }
      return (
        <Box key={fieldKey} sx={{ position: 'relative' }}>
          <CustomRHFAutoComplete
            name={fieldKey}
            label={labelText}
            options={field.options || []}
            disabled={isDisabled}
          />
          {hasDescription && renderDescriptionTooltip(field.description)}
        </Box>
      );

    case 'currency':
      return (
        <Box key={fieldKey} sx={{ position: 'relative' }}>
          <AmountField {...commonProps} />
          {hasDescription && renderDescriptionTooltip(field.description)}
        </Box>
      );

    case 'number':
      return (
        <Box key={fieldKey} sx={{ position: 'relative' }}>
          <RHFTextField {...commonProps} type="number" />
          {hasDescription && renderDescriptionTooltip(field.description)}
        </Box>
      );

    case 'checkbox':
      return (
        <Box key={fieldKey} sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
          <RHFCheckbox name={fieldKey} label={field.label} disabled={isDisabled} />
          {hasDescription && (
            <Tooltip title={field.description} arrow placement="top">
              <IconButton size="small" sx={{ p: 0.25, color: 'info.main' }}>
                <Iconify icon="eva:info-outline" width={16} />
              </IconButton>
            </Tooltip>
          )}
        </Box>
      );

    case 'date':
      return (
        <Box key={fieldKey} sx={{ position: 'relative' }}>
          <RHFTextField {...commonProps} type="date" />
          {hasDescription && renderDescriptionTooltip(field.description)}
        </Box>
      );

    case 'text':
    default:
      return (
        <Box key={fieldKey} sx={{ position: 'relative' }}>
          <RHFTextField {...commonProps} />
          {hasDescription && renderDescriptionTooltip(field.description)}
        </Box>
      );
  }
};
