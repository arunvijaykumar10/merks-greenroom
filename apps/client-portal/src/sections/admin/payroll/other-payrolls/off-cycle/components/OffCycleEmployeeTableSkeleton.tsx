import { Box, Card, Skeleton } from '@mui/material';

import { TableSkeleton } from 'src/components/table';

export const OffCycleEmployeeTableSkeleton = () => (
  <Card sx={{ mt: 3 }}>
    <Box sx={{ p: 2 }}>
      <Skeleton variant="text" width={200} height={24} sx={{ mb: 2 }} />
      <TableSkeleton rowCount={5} cellCount={4} />
    </Box>
  </Card>
);
