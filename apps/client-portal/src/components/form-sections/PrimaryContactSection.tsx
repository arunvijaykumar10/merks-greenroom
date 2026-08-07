import { Stack, Typography } from '@mui/material';

import { NameField, EmailField } from 'src/components/form-fields';

interface PrimaryContactSectionProps {
  disabled?: boolean;
  prefix?: string;
  size?: 'small' | 'medium';
  disableTitle?: boolean;
}

const PrimaryContactSection = ({
  disabled = false,
  prefix = 'primary_contact',
  size = 'medium',
  disableTitle = false,
}: PrimaryContactSectionProps) => (
  <Stack spacing={2}>
    {!disableTitle && <Typography variant="subtitle1">Primary Contact</Typography>}
    <EmailField name={`${prefix}.email`} label="Email *" disabled={disabled} size={size} />
    <Stack spacing={2} direction={{ xs: 'column', md: 'row' }}>
      <NameField
        name={`${prefix}.first_name`}
        label="First Name *"
        disabled={disabled}
        size={size}
      />
      <NameField name={`${prefix}.last_name`} label="Last Name *" disabled={disabled} size={size} />
    </Stack>
  </Stack>
);

export default PrimaryContactSection;
export { PrimaryContactSection };
