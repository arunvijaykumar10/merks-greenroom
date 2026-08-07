import { Box, Stack, Typography } from '@mui/material';

import { Iconify } from 'src/components/iconify';

export const PayrollUnionEmptyState = () => (
  <Box
    sx={{
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      justifyContent: 'center',
      py: 12,
      px: 4,
      textAlign: 'center',
      background:
        'linear-gradient(135deg, rgba(248, 250, 252, 0.8) 0%, rgba(241, 245, 249, 0.9) 100%)',
      borderRadius: 3,
      border: '2px dashed',
      borderColor: 'divider',
    }}
  >
    <Box
      sx={{
        width: 80,
        height: 80,
        borderRadius: '50%',
        bgcolor: 'primary.lighter',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        mb: 3,
      }}
    >
      <Iconify
        icon="solar:users-group-rounded-bold"
        sx={{ width: 40, height: 40, color: 'primary.main' }}
      />
    </Box>

    <Stack spacing={1} alignItems="center">
      <Typography
        variant="h6"
        color="text.primary"
        sx={{
          fontWeight: 600,
          fontSize: '1.25rem',
        }}
      >
        No Union Reports Available
      </Typography>
      <Typography
        variant="body2"
        color="text.secondary"
        sx={{
          maxWidth: 400,
          lineHeight: 1.6,
        }}
      >
        Union reports will appear here once payroll data is processed and union members are
        identified.
      </Typography>
    </Stack>
  </Box>
);
