import type { ButtonProps } from '@mui/material';

import { Box, Button } from '@mui/material';

import { Iconify } from 'src/components/iconify';

type PayrollAddButtonProps = ButtonProps & {
  label: string;
};

export const PayrollAddPayAdjustmentButton = ({ label, ...props }: PayrollAddButtonProps) => (
  <Box sx={{ mt: 1 }}>
    <Button
      size="small"
      variant="contained"
      startIcon={<Iconify icon="ph:plus-circle-bold" />}
      sx={{
        whiteSpace: 'nowrap',
        bgcolor: 'primary.lighter',
        color: 'primary.dark',
        fontWeight: 500,
        textTransform: 'none',
        borderRadius: 2,
        '&:hover': {
          bgcolor: 'primary.lighter',
        },
      }}
      {...props}
    >
      {label}
    </Button>
  </Box>
);
