import { Stack, Avatar, TableRow, Checkbox, Skeleton, TableCell, IconButton } from '@mui/material';

import { Iconify } from 'src/components/iconify';

interface PayrollRowSkeletonProps {
  columnCount?: number;
}

export const PayrollRowSkeleton = ({ columnCount = 7 }: PayrollRowSkeletonProps) => (
  <TableRow sx={{ height: 72 }}>
    <TableCell padding="checkbox">
      <Stack direction="row" alignItems="center" spacing={1}>
        <Checkbox disabled />
        <IconButton size="small" disabled>
          <Iconify icon="eva:arrow-ios-downward-fill" />
        </IconButton>
      </Stack>
    </TableCell>
    <TableCell>
      <Stack direction="row" alignItems="center" spacing={2}>
        <Avatar sx={{ width: 40, height: 40 }}>
          <Skeleton variant="circular" width={40} height={40} />
        </Avatar>
        <Stack>
          <Skeleton width={140} height={16} />
          <Skeleton width={100} height={12} />
        </Stack>
      </Stack>
    </TableCell>
    {Array.from({ length: columnCount - 2 }, (_, index) => index + 2).map((colIndex) => (
      <TableCell key={`skeleton-col-${colIndex}`} align="right">
        <Skeleton width={colIndex === 2 ? 120 : 100} height={20} />
      </TableCell>
    ))}
  </TableRow>
);
