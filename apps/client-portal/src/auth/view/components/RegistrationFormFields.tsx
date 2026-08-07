import { useRef, useState } from 'react';
import { useFormContext } from 'react-hook-form';

import { Box, Stack, Popover, Typography } from '@mui/material';

import { RHFAutocomplete } from 'src/components/hook-form';
import { NameField, FEINField, EmailField, AdminRolesField } from 'src/components/form-fields';

import { PasswordField } from './PasswordField';
import { PolicyCheckbox } from './PolicyCheckbox';
import { PasswordConditions } from './PasswordConditions';
import { ENTITY_TYPES, LLC_TAX_CLASSIFICATION } from '../constants';

export const RegistrationFormFields = () => {
  const { watch } = useFormContext();
  const password = watch('password');
  const entityType = watch('entity_type');
  const [isPasswordFocused, setIsPasswordFocused] = useState(false);
  const passwordFieldRef = useRef<HTMLDivElement>(null);
  const isLLC = entityType === 'Limited Liability Company';

  return (
    <Stack spacing={3}>
      <Typography variant="subtitle1">Company Information</Typography>
      <NameField name="entity_name" label="Entity Name *" allowDigits />
      <RHFAutocomplete options={ENTITY_TYPES} name="entity_type" label="Entity Type *" />
      {isLLC && (
        <RHFAutocomplete
          options={LLC_TAX_CLASSIFICATION}
          name="entity_sub_type"
          label="LLC tax classification *"
        />
      )}
      <AdminRolesField name="roles" label="Role/Title *" />
      <FEINField name="fein" label="FEIN *" />

      <Typography variant="subtitle1">User Information</Typography>
      <Box
        sx={{
          display: 'flex',
          gap: { xs: 3, sm: 2 },
          flexDirection: { xs: 'column', sm: 'row' },
        }}
      >
        <NameField name="first_name" label="First name *" />
        <NameField name="last_name" label="Last name *" />
      </Box>

      <EmailField name="email_address" label="Email address *" />

      <Box ref={passwordFieldRef}>
        <PasswordField
          name="password"
          label="Password *"
          onFocus={() => setIsPasswordFocused(true)}
          onBlur={() => setIsPasswordFocused(false)}
        />
      </Box>

      <Popover
        open={isPasswordFocused}
        anchorEl={passwordFieldRef.current}
        anchorOrigin={{
          vertical: 'bottom',
          horizontal: 'right',
        }}
        transformOrigin={{
          vertical: 'top',
          horizontal: 'right',
        }}
        sx={{ mt: 1 }}
        disableAutoFocus
        disableEnforceFocus
      >
        <Box sx={{ p: 2 }}>
          <PasswordConditions password={password} />
        </Box>
      </Popover>
      <PasswordField name="confirm_password" label="Confirm Password *" />

      <PolicyCheckbox name="terms_and_conditions" label="Terms and Conditions *" />
      <PolicyCheckbox name="privacy_policy" label="Privacy Policy *" />
    </Stack>
  );
};
