import { Box, Stack, Skeleton } from '@mui/material';

export const RepresentativeFormSkeleton = () => (
  <Stack spacing={4}>
    <Box
      sx={{ bgcolor: 'background.paper', p: 3, borderRadius: 2, border: 1, borderColor: 'divider' }}
    >
      <Skeleton variant="text" width={150} height={24} sx={{ mb: 2 }} />
      <Stack spacing={3}>
        <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
          <Skeleton variant="rounded" height={56} sx={{ flex: 1 }} />
          <Skeleton variant="rounded" height={56} sx={{ flex: 1 }} />
        </Stack>
        <Skeleton variant="rounded" height={56} />
      </Stack>
    </Box>
    <Box
      sx={{ bgcolor: 'background.paper', p: 3, borderRadius: 2, border: 1, borderColor: 'divider' }}
    >
      <Skeleton variant="text" width={180} height={24} sx={{ mb: 2 }} />
      <Stack spacing={2}>
        <Skeleton variant="rounded" height={56} />
        <Skeleton variant="rounded" height={56} />
        <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
          <Skeleton variant="rounded" height={56} sx={{ flex: 1 }} />
          <Skeleton variant="rounded" height={56} sx={{ flex: 1 }} />
        </Stack>
      </Stack>
    </Box>
  </Stack>
);
