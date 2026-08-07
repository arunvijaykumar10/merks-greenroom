import type { UserTableRow } from 'src/pages/users/types';

import _ from 'lodash';

import { Box, Typography } from '@mui/material';

import { RHFCheckbox } from 'src/components/hook-form';
import { PhoneField } from 'src/components/form-fields';

interface UserFormContentProps {
  userData?: UserTableRow | null;
  activeUsersCount: number;
}

const UserFormContent = ({ userData, activeUsersCount }: UserFormContentProps) => {
  const isLastActiveUser = _.isEqual(activeUsersCount, 1) && _.get(userData, 'active', false);

  return (
    <>
      {!_.isNil(userData) && (
        <>
          <PhoneField name="phone" label="Phone Number" />
          <Box>
            <RHFCheckbox
              name="is_active"
              label="Is Active User?"
              disabled={isLastActiveUser}
              slotProps={{
                wrapper: {
                  sx: {
                    mt: 1,
                    mb: 1,
                  },
                },
                checkbox: {
                  sx: {
                    color: 'primary.main',
                    '&.Mui-checked': {
                      color: 'primary.dark',
                    },
                  },
                },
              }}
              sx={{
                alignItems: 'center',
                '& .MuiFormControlLabel-label': {
                  fontSize: '0.95rem',
                  fontWeight: 500,
                  color: 'text.secondary',
                },
              }}
            />
            {isLastActiveUser && (
              <Typography variant="caption" color="error.main" sx={{ display: 'block' }}>
                This user is the only active Admin and cannot be deactivated
              </Typography>
            )}
          </Box>
        </>
      )}
    </>
  );
};

export default UserFormContent;
