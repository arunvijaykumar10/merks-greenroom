import { Box, Stack, Paper, Typography } from '@mui/material';

import { RHFRadioGroup } from 'src/components/hook-form';
import { AmountField, CustomRHFAutoComplete } from 'src/components/form-fields';

interface TaxFormSectionProps {
  title: string;
  children?: React.ReactNode;
}

interface FilingStatusFieldProps {
  name: string;
  options: Array<{ label: string; value: string }>;
  size?: 'small' | 'medium';
}

interface TaxAmountFieldsProps {
  fields: Array<{
    name: string;
    label: string;
    required?: boolean;
  }>;
  columns?: number;
}

export const TaxFormSection = ({ title, children }: TaxFormSectionProps) => (
  <Paper variant="outlined" sx={{ p: 3, borderRadius: 2 }}>
    <Typography variant="h6" sx={{ mb: 3 }}>
      {title}
    </Typography>
    <Stack spacing={3}>{children}</Stack>
  </Paper>
);

export const FilingStatusField = ({ name, options, size = 'medium' }: FilingStatusFieldProps) => (
  <CustomRHFAutoComplete name={name} label="Filing Status *" options={options} size={size} />
);

export const TaxAmountFields = ({ fields, columns = 2 }: TaxAmountFieldsProps) => (
  <Box sx={{ display: 'grid', gridTemplateColumns: `repeat(${columns}, 1fr)`, gap: 2 }}>
    {fields.map(({ name, label, required }) => (
      <AmountField key={name} name={name} label={required ? `${label} *` : label} />
    ))}
  </Box>
);

export const MultiJobsField = ({ name }: { name: string }) => (
  <RHFRadioGroup
    name={name}
    label="Multiple Jobs or Spouse Works"
    options={[
      { label: 'Yes', value: 'yes' },
      { label: 'No', value: 'no' },
    ]}
    row
  />
);

export const TaxClassificationField = ({
  name,
  size = 'medium',
}: {
  name: string;
  size?: 'small' | 'medium';
}) => (
  <CustomRHFAutoComplete
    name={name}
    label="Federal tax classification *"
    options={[
      { label: 'Individual/sole proprietor', value: 'individual' },
      { label: 'C Corp', value: 'c_corp' },
      { label: 'S Corp', value: 's_corp' },
      { label: 'Partnership', value: 'partnership' },
      { label: 'Trust/estate', value: 'trust_estate' },
      { label: 'Limited liability company', value: 'llc' },
      { label: 'Other', value: 'other' },
    ]}
    size={size}
  />
);
