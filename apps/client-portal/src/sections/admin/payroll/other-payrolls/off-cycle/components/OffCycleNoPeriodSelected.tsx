import { Box, Typography } from '@mui/material';

import { Iconify } from 'src/components/iconify';

export const OffCycleNoPeriodSelected = () => (
  <Box
    sx={{
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      justifyContent: 'center',
      py: 8,
      textAlign: 'center',
    }}
  >
    <Iconify icon="heroicons:calendar-days" width={64} sx={{ color: 'text.disabled', mb: 2 }} />
    <Typography variant="h6" color="text.secondary">
      Select a pay period to view available employees
    </Typography>
  </Box>
);
