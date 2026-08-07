import { Box, Stack, Typography } from '@mui/material';
import { alpha, useTheme } from '@mui/material/styles';

import { getCellStyles } from '../utils/cellWidths';
import { PayrollDetailsCellBox } from './PayrollDetailsCellBox';

interface PayrollDetailsTotalRowProps {
  value: string;
  isSummaryRow?: boolean;
  primaryHeaderType?: 'wages' | 'deductions' | 'taxes' | 'net_pay' | 'employer_fringe';
}

const EmptyCell = ({ type }: { type: 'type' | 'rate' | 'unit' | 'amount' | 'code' }) => (
  <Box sx={{ ...getCellStyles(type) }} />
);

export const PayrollDetailsTotalRow = ({
  value,
  isSummaryRow = false,
  primaryHeaderType,
}: PayrollDetailsTotalRowProps) => {
  const theme = useTheme();

  const textColor = isSummaryRow
    ? alpha(theme.palette.primary.contrastText, 0.9)
    : alpha(theme.palette.text.primary, 0.8);

  const valueCell = (
    <PayrollDetailsCellBox width="amount" align="right">
      <Typography
        variant="body2"
        sx={{
          fontWeight: 600,
          color: textColor,
          borderTop: 1,
          pt: 0.75,
          borderColor: 'divider',
          textAlign: 'right',
        }}
      >
        {value}
      </Typography>
    </PayrollDetailsCellBox>
  );

  const renderCells = () => {
    switch (primaryHeaderType) {
      case 'wages':
        return (
          <Stack direction="row" spacing={1} sx={{ py: 0.25 }}>
            <EmptyCell type="type" />
            <EmptyCell type="rate" />
            <EmptyCell type="unit" />
            {valueCell}
            <EmptyCell type="code" />
          </Stack>
        );

      case 'deductions':
        return (
          <Stack direction="row" spacing={1} sx={{ py: 0.25 }}>
            <EmptyCell type="type" />
            {valueCell}
            <EmptyCell type="code" />
          </Stack>
        );

      case 'taxes':
      case 'employer_fringe':
        return (
          <Stack direction="row" spacing={1} sx={{ py: 0.25 }}>
            <EmptyCell type="type" />
            {valueCell}
          </Stack>
        );

      case 'net_pay':
        return valueCell;

      default:
        return valueCell;
    }
  };

  return (
    <Box
      sx={{
        display: 'flex',
        borderTop: `1px solid ${alpha(theme.palette.divider, 0.5)}`,
      }}
    >
      {renderCells()}
    </Box>
  );
};
