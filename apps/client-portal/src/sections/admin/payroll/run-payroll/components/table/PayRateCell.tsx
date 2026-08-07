import { Box, Chip, TableCell, Typography } from '@mui/material';

import { fCurrency } from 'src/utils/format-number';

interface PayRateCellProps {
  rate: number;
  period: string;
  earningCode?: string;
}

export const PayRateCell = ({ rate, period, earningCode }: PayRateCellProps) => (
  <TableCell>
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
      <Typography variant="body2" fontWeight={600}>
        {fCurrency(rate)}/{period}
      </Typography>
      {earningCode && (
        <Chip
          label={earningCode}
          size="small"
          variant="soft"
          color="primary"
          sx={{ width: 'fit-content' }}
        />
      )}
    </Box>
  </TableCell>
);
