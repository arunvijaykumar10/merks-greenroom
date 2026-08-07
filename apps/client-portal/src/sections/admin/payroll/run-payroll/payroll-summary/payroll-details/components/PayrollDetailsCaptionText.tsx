import { Typography } from '@mui/material';
import { alpha, useTheme } from '@mui/material/styles';

interface PayrollDetailsCaptionTextProps {
  children: React.ReactNode;
  isSummaryRow?: boolean;
  align?: 'left' | 'center' | 'right';
}

export const PayrollDetailsCaptionText = ({
  children,
  isSummaryRow = false,
  align = 'left',
}: PayrollDetailsCaptionTextProps) => {
  const theme = useTheme();

  const textColor = isSummaryRow
    ? alpha(theme.palette.primary.contrastText, 0.9)
    : alpha(theme.palette.text.primary, 0.8);

  return (
    <Typography
      variant="caption"
      sx={{
        color: textColor,
        fontWeight: 500,
        textAlign: align,
      }}
    >
      {children}
    </Typography>
  );
};
