import { Box, Stack, Skeleton } from '@mui/material';

export const OffCyclePeriodSelectorSkeleton = () => (
  <Box
    sx={{
      backgroundColor: '#E8F5E8',
      p: 3,
      borderRadius: 2,
      mt: 2,
    }}
  >
    <Stack spacing={1}>
      <Skeleton variant="text" width={200} height={24} />
      <Skeleton variant="text" width={400} height={20} />
      <Stack direction="row" spacing={2} alignItems="center" sx={{ mt: 2 }}>
        <Skeleton variant="rectangular" width={400} height={40} />
        <Skeleton variant="text" width={150} height={20} />
      </Stack>
    </Stack>
  </Box>
);
