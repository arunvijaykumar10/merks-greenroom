import { Box, Card, Stack, Skeleton } from '@mui/material';

export const PayrollUnionCardSkeleton = () => (
  <Card
    sx={{
      p: 3,
      borderRadius: 3,
      border: '1px solid',
      borderColor: 'grey.300',
    }}
  >
    <Stack spacing={3}>
      {/* Header */}
      <Stack direction="row" alignItems="flex-start" justifyContent="space-between">
        <Stack direction="row" alignItems="center" spacing={2}>
          <Skeleton variant="rounded" width={48} height={48} />
          <Box>
            <Skeleton variant="text" width={180} height={28} />
            <Skeleton variant="text" width={60} height={20} />
          </Box>
        </Stack>
        <Stack direction="row" alignItems="center" spacing={1.5}>
          <Skeleton variant="rounded" width={120} height={36} />
          <Skeleton variant="rounded" width={100} height={36} />
        </Stack>
      </Stack>

      {/* Bottom Section */}
      <Stack direction="row" alignItems="center" justifyContent="space-between" spacing={2}>
        <Skeleton variant="text" width={200} height={20} />
        <Skeleton variant="rounded" width={140} height={40} />
      </Stack>
    </Stack>
  </Card>
);
