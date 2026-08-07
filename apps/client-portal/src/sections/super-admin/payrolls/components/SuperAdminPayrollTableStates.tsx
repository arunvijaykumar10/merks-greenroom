import _ from 'lodash';

import { Box, TableRow, Skeleton, TableCell, Typography } from '@mui/material';

import { Iconify } from 'src/components/iconify';

interface SuperAdminPayrollTableStatesProps {
  isLoading?: boolean;
  isEmpty?: boolean;
  activeTab?: string;
}

export function SuperAdminPayrollTableStates({
  isLoading,
  isEmpty,
  activeTab,
}: Readonly<SuperAdminPayrollTableStatesProps>) {
  if (isLoading) {
    return (
      <>
        {Array.from({ length: 5 }).map(() => (
          <TableRow key={_.uniqueId('skeleton-row-')}>
            <TableCell>
              <Skeleton height={40} />
            </TableCell>
            <TableCell>
              <Skeleton height={32} width={80} />
            </TableCell>
            <TableCell>
              <Skeleton height={32} width={100} />
            </TableCell>
            <TableCell>
              <Skeleton height={40} />
            </TableCell>
            <TableCell>
              <Skeleton height={32} width={80} />
            </TableCell>
            <TableCell>
              <Skeleton height={32} width={80} />
            </TableCell>
          </TableRow>
        ))}
      </>
    );
  }

  if (isEmpty) {
    return (
      <TableRow>
        <TableCell colSpan={6} sx={{ textAlign: 'center', py: 8 }}>
          <Box display="flex" flexDirection="column" alignItems="center" gap={2}>
            <Iconify icon="solar:inbox-in-bold" width={64} color="text.disabled" />
            <Typography variant="h6" color="text.secondary">
              No payroll runs found
            </Typography>
            <Typography variant="body2" color="text.disabled">
              {activeTab === 'all'
                ? 'There are no payroll runs available.'
                : `No payroll runs with status "${_.startCase(activeTab)}".`}
            </Typography>
          </Box>
        </TableCell>
      </TableRow>
    );
  }

  return null;
}
