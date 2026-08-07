import _ from 'lodash';

import { TableRow, useTheme, TableHead, TableCell, Typography } from '@mui/material';

import { getCellStyles, getPrimaryHeaderStyles } from '../utils/cellWidths';

type CellType = 'type' | 'rate' | 'unit' | 'amount' | 'code';

interface HeaderCellProps {
  children: React.ReactNode;
  cellType: CellType;
  colSpan?: number;
  bgcolor?: string;
  borderRight?: boolean;
  isPrimary?: boolean;
}

const HeaderCell = ({
  children,
  cellType,
  colSpan,
  bgcolor,
  borderRight,
  isPrimary,
}: HeaderCellProps) => {
  const theme = useTheme();

  return (
    <TableCell
      colSpan={colSpan}
      sx={{
        bgcolor: bgcolor || theme.palette.grey[100],
        color: theme.palette.text.primary,
        fontWeight: isPrimary ? 700 : 600,
        fontSize: isPrimary ? '0.875rem' : '0.75rem',
        borderRight: borderRight ? `1px solid ${theme.palette.divider}` : undefined,
        position: 'sticky',
        top: isPrimary ? 0 : 32,
        zIndex: isPrimary ? 11 : 10,
        textAlign: 'center',
        py: 0.5,
        ...(isPrimary ? getPrimaryHeaderStyles(cellType as any) : getCellStyles(cellType)),
      }}
      className={borderRight ? 'border-section' : undefined}
    >
      <Typography
        variant={isPrimary ? 'subtitle1' : 'body2'}
        sx={{
          fontWeight: isPrimary ? 700 : 600,
          fontSize: isPrimary ? '0.875rem' : '0.75rem',
          color: theme.palette.text.primary,
        }}
      >
        {children}
      </Typography>
    </TableCell>
  );
};

export const PayrollDetailsTableHeader = () => {
  const theme = useTheme();

  const primaryHeaders = [
    {
      title: 'Wages',
      colSpan: 5,
      bgcolor: theme.palette.primary.lighter,
      color: theme.palette.primary.main,
    },
    {
      title: 'Deduction/Addition',
      colSpan: 3,
      bgcolor: theme.palette.warning.lighter,
      color: theme.palette.warning.main,
    },
    {
      title: 'Taxes',
      colSpan: 2,
      bgcolor: theme.palette.error.lighter,
      color: theme.palette.error.main,
    },
    {
      title: 'Net Pay',
      colSpan: 1,
      bgcolor: theme.palette.success.lighter,
      color: theme.palette.success.main,
    },
    {
      title: 'Employer Fringe',
      colSpan: 2,
      bgcolor: theme.palette.info.lighter,
      color: theme.palette.info.main,
    },
  ];

  const secondaryHeaders = [
    'Type',
    'Rate',
    'Unit',
    'Amount',
    'Code',
    'Type',
    'Amount',
    'Code',
    'Type',
    'Amount',
    'Amount',
    'Type',
    'Amount',
  ];

  const cellTypes: CellType[] = [
    'type',
    'rate',
    'unit',
    'amount',
    'code',
    'type',
    'amount',
    'code',
    'type',
    'amount',
    'amount',
    'type',
    'amount',
  ];

  const borderPositions = new Set([4, 7, 9, 10]);

  return (
    <TableHead>
      <TableRow>
        {primaryHeaders.map((header, index) => (
          <HeaderCell
            key={header.title}
            cellType={
              _.join(
                _.filter(_.split(_.toLower(header.title), ''), (char) => /[a-z]/.test(char)),
                ''
              ) as CellType
            }
            colSpan={header.colSpan}
            bgcolor={header.bgcolor}
            borderRight={index < primaryHeaders.length - 1}
            isPrimary
          >
            {header.title}
          </HeaderCell>
        ))}
      </TableRow>

      <TableRow>
        {secondaryHeaders.map((header, index) => (
          <HeaderCell
            key={`${header}-${index}`}
            cellType={cellTypes[index]}
            borderRight={borderPositions.has(index)}
          >
            {header}
          </HeaderCell>
        ))}
      </TableRow>
    </TableHead>
  );
};
