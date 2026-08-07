import { Paper, Table, TableRow, Skeleton, TableHead, TableCell, TableBody } from '@mui/material';

import { TableSkeleton } from 'src/components/table/table-skeleton';

interface TableSectionSkeletonProps {
  titleWidth?: number;
  columns: string[];
  hasClassCodes?: boolean;
}

export const TableSectionSkeleton = ({
  titleWidth = 120,
  columns,
  hasClassCodes = false,
}: TableSectionSkeletonProps) => (
  <Paper sx={{ p: 3 }}>
    <Skeleton variant="text" width={titleWidth} height={32} sx={{ mb: 2 }} />
    <Table size="small">
      <TableHead>
        <TableRow>
          {columns.map((column) => (
            <TableCell key={column}>{column}</TableCell>
          ))}
          {hasClassCodes && <TableCell>Cost Code</TableCell>}
        </TableRow>
      </TableHead>
      <TableBody>
        <TableSkeleton rowCount={3} cellCount={columns.length + (hasClassCodes ? 1 : 0)} />
      </TableBody>
    </Table>
  </Paper>
);
