import type { ReactNode } from 'react';

import { Table, TableRow, TableHead, TableCell, TableBody } from '@mui/material';

export interface CrudTableColumn {
  label: string;
  align?: 'left' | 'right' | 'center';
  minWidth?: number;
  width?: number;
}

interface CrudTableProps {
  columns: CrudTableColumn[];
  children: ReactNode;
}

export const CrudTable = ({ columns, children }: CrudTableProps) => (
  <Table sx={{ '& .MuiTableCell-root': { py: 1.5, px: 2 } }}>
    <TableHead>
      <TableRow
        sx={{
          '& .MuiTableCell-head': {
            fontWeight: 600,
            bgcolor: 'grey.100',
            color: 'text.primary',
          },
        }}
      >
        {columns.map((col) => (
          <TableCell
            key={col.label}
            align={col.align}
            sx={{ minWidth: col.minWidth, width: col.width }}
          >
            {col.label}
          </TableCell>
        ))}
      </TableRow>
    </TableHead>
    <TableBody>{children}</TableBody>
  </Table>
);
