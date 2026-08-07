import { Skeleton, TableRow, TableCell } from '@mui/material';

export const PayrollTableSkeleton = () => (
  <>
    {Array.from({ length: 5 }, (_, i) => `skeleton-row-${i}`).map((key) => (
      <TableRow key={key}>
        <TableCell>
          <Skeleton width="100%" />
        </TableCell>
        <TableCell>
          <Skeleton width="80%" />
        </TableCell>
        <TableCell>
          <Skeleton width="60%" />
        </TableCell>
        <TableCell>
          <Skeleton width="70%" />
        </TableCell>
        <TableCell>
          <Skeleton width="50%" />
        </TableCell>
      </TableRow>
    ))}
  </>
);
