import { Box } from '@mui/material';

import { getCellStyles } from '../utils/cellWidths';

import type { CellWidthType } from './PayrollDetailsConstants';

interface PayrollDetailsCellBoxProps {
  width: CellWidthType;
  children: React.ReactNode;
  align?: 'left' | 'center' | 'right';
}

export const PayrollDetailsCellBox = ({
  width,
  children,
  align = 'left',
}: PayrollDetailsCellBoxProps) => (
  <Box sx={{ ...getCellStyles(width), textAlign: align }}>{children}</Box>
);
