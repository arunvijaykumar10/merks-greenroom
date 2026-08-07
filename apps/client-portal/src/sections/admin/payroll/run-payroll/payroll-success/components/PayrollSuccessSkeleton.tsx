import _ from 'lodash';

import { Box, Card, Stack, Skeleton, Container } from '@mui/material';

export const PayrollSuccessSkeleton = () => (
  <Container maxWidth="xl">
    <Card sx={{ p: { xs: 2, sm: 3, md: 4 }, bgcolor: '#f8f9fa' }}>
      {/* Title */}
      <Skeleton variant="text" width={200} height={40} sx={{ mb: 3 }} />

      {/* Summary Cards */}
      <Stack spacing={3} sx={{ mb: 4 }}>
        <Box
          sx={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))',
            gap: 2,
          }}
        >
          {_.map(_.range(4), (index) => (
            <Card key={index} sx={{ p: 3, boxShadow: 2 }}>
              <Skeleton variant="text" width={140} height={24} sx={{ mb: 1 }} />
              <Skeleton variant="text" width={100} height={36} sx={{ fontWeight: 'bold' }} />
            </Card>
          ))}
        </Box>
      </Stack>

      {/* Main Content Card */}
      <Card sx={{ p: 4, boxShadow: 3, borderRadius: 2 }}>
        {/* Chart/Summary Title */}
        <Skeleton variant="text" width={180} height={32} sx={{ mb: 4 }} />

        {/* Chart Area or Category Grid */}
        <Box sx={{ display: 'flex', justifyContent: 'center', mb: 4 }}>
          <Skeleton variant="circular" width={300} height={300} />
        </Box>

        {/* Category List */}
        <Box
          sx={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
            gap: 2,
            mb: 4,
          }}
        >
          {_.map(_.range(8), (index) => (
            <Box key={index} sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
              <Skeleton variant="rectangular" width={16} height={16} sx={{ borderRadius: 1 }} />
              <Skeleton variant="text" width={120} height={20} />
              <Skeleton variant="text" width={40} height={20} />
            </Box>
          ))}
        </Box>

        {/* Action Button */}
        <Box sx={{ display: 'flex', justifyContent: 'center' }}>
          <Skeleton variant="rectangular" width={160} height={48} sx={{ borderRadius: 2 }} />
        </Box>
      </Card>
    </Card>
  </Container>
);
