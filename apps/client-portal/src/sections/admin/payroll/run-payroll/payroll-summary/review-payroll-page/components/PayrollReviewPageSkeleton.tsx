import { Box, Card, Stack, Divider, Skeleton, CardContent } from '@mui/material';

export const PayrollReviewPageSkeleton = () => (
  <Box sx={{ px: 4, py: 2 }}>
    {/* Header */}
    <Box sx={{ mb: 2 }}>
      <Skeleton variant="text" width={200} height={40} sx={{ mb: 1 }} />
      <Skeleton variant="text" width={600} height={24} />
    </Box>

    {/* Summary Card */}
    <Card sx={{ mb: 3, boxShadow: 3, borderRadius: 2 }}>
      <CardContent sx={{ p: 4 }}>
        <Stack direction="row" alignItems="center" spacing={2} sx={{ mb: 4 }}>
          <Skeleton variant="text" width={150} height={20} />
          <Skeleton variant="rounded" width={250} height={40} />
        </Stack>

        <Box
          sx={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
            gap: 3,
          }}
        >
          {Array.from({ length: 4 }, (__, index) => (
            <Box key={index}>
              <Skeleton variant="text" width={120} height={40} sx={{ mb: 1 }} />
              <Skeleton variant="text" width={100} height={24} />
            </Box>
          ))}
        </Box>
      </CardContent>
    </Card>

    {/* Payment Details Card */}
    <Card sx={{ boxShadow: 3, borderRadius: 2 }}>
      <CardContent sx={{ p: 4 }}>
        <Box sx={{ mb: 3, pb: 2, borderBottom: '2px solid', borderColor: 'divider' }}>
          <Skeleton variant="text" width={150} height={32} />
        </Box>

        <Box sx={{ mb: 3 }}>
          {Array.from({ length: 8 }, (__, index) => (
            <Box key={index} sx={{ mb: 0.5 }}>
              <Box
                sx={{
                  display: 'flex',
                  alignItems: 'center',
                  py: 2,
                  px: 2,
                  borderRadius: 1,
                }}
              >
                <Skeleton variant="circular" width={32} height={32} sx={{ mr: 2 }} />
                <Box sx={{ flex: 1 }}>
                  <Skeleton variant="text" width={150} height={20} />
                </Box>
                <Skeleton variant="text" width={80} height={24} />
              </Box>
            </Box>
          ))}
        </Box>

        <Divider sx={{ my: 3, borderWidth: 2 }} />

        <Box
          sx={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            p: 3,
            bgcolor: 'primary.50',
            borderRadius: 2,
            border: '2px solid',
            borderColor: 'primary.200',
          }}
        >
          <Skeleton variant="text" width={120} height={32} />
          <Skeleton variant="text" width={100} height={40} />
        </Box>
      </CardContent>
    </Card>
  </Box>
);
