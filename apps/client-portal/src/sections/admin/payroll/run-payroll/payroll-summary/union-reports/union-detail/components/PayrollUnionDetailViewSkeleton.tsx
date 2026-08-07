import {
  Box,
  Card,
  Stack,
  Table,
  TableRow,
  Skeleton,
  TableHead,
  TableCell,
  TableBody,
  TableContainer,
} from '@mui/material';

export const PayrollUnionDetailViewSkeleton = () => {
  const headerColumns = [
    'name',
    'ssn',
    'salary',
    'adjustments',
    'gross',
    'dues',
    'health',
    'pension',
    'k401-1',
    'k401-3',
    'defer',
  ];
  const dataColumns = [
    'salary',
    'adjustments',
    'gross',
    'dues',
    'health',
    'pension',
    'k401-1',
    'k401-3',
    'defer',
  ];

  return (
    <Box sx={{ p: 2 }}>
      {/* Header Skeleton */}
      <Card
        sx={{
          p: 2,
          mb: 2,
          borderRadius: 3,
          border: '1px solid',
          borderColor: 'grey.300',
        }}
      >
        <Stack direction="row" alignItems="center" justifyContent="space-between">
          {/* Left Side - Back Button + Union Info */}
          <Stack direction="row" alignItems="center" spacing={2}>
            <Skeleton variant="circular" width={32} height={32} />
            <Skeleton variant="rounded" width={48} height={48} sx={{ borderRadius: 2 }} />
            <Box>
              <Skeleton variant="text" width={200} height={28} />
              <Skeleton variant="text" width={150} height={20} />
            </Box>
          </Stack>

          {/* Right Side - Submit Button */}
          <Skeleton variant="rounded" width={140} height={44} sx={{ borderRadius: 2 }} />
        </Stack>
      </Card>

      {/* Table Skeleton */}
      <Card sx={{ borderRadius: 3, overflow: 'hidden' }}>
        <TableContainer>
          <Table>
            <TableHead>
              <TableRow sx={{ bgcolor: 'grey.50' }}>
                {headerColumns.map((column) => (
                  <TableCell key={`header-${column}`}>
                    <Skeleton variant="text" width={80} height={20} />
                  </TableCell>
                ))}
              </TableRow>
            </TableHead>
            <TableBody>
              {/* Job Title Header Skeleton */}
              <TableRow>
                <TableCell colSpan={11} sx={{ bgcolor: 'primary.lighter', py: 2 }}>
                  <Stack direction="row" alignItems="center" spacing={1}>
                    <Skeleton variant="circular" width={16} height={16} />
                    <Skeleton variant="text" width={120} height={20} />
                  </Stack>
                </TableCell>
              </TableRow>

              {/* Employee Rows Skeleton */}
              {Array.from({ length: 3 }, (_, rowIndex) => (
                <TableRow key={`employee-row-${rowIndex}`}>
                  <TableCell>
                    <Skeleton variant="text" width={140} height={20} />
                  </TableCell>
                  <TableCell>
                    <Skeleton variant="text" width={80} height={20} />
                  </TableCell>
                  {dataColumns.map((column) => (
                    <TableCell key={`employee-${rowIndex}-${column}`} align="right">
                      <Skeleton variant="text" width={60} height={20} />
                    </TableCell>
                  ))}
                </TableRow>
              ))}

              {/* Job Title Total Skeleton */}
              <TableRow sx={{ bgcolor: 'info.lighter' }}>
                <TableCell>
                  <Stack direction="row" alignItems="center" spacing={1}>
                    <Skeleton variant="circular" width={16} height={16} />
                    <Skeleton variant="text" width={100} height={20} />
                  </Stack>
                </TableCell>
                <TableCell />
                {dataColumns.map((column) => (
                  <TableCell key={`job-total-${column}`} align="right">
                    <Skeleton variant="text" width={60} height={20} />
                  </TableCell>
                ))}
              </TableRow>

              {/* Grand Total Skeleton */}
              <TableRow sx={{ bgcolor: 'success.lighter' }}>
                <TableCell>
                  <Stack direction="row" alignItems="center" spacing={1.5}>
                    <Skeleton variant="circular" width={24} height={24} />
                    <Skeleton variant="text" width={120} height={24} />
                  </Stack>
                </TableCell>
                <TableCell />
                {dataColumns.map((column) => (
                  <TableCell key={`grand-total-${column}`} align="right">
                    <Skeleton variant="text" width={60} height={20} />
                  </TableCell>
                ))}
              </TableRow>
            </TableBody>
          </Table>
        </TableContainer>
      </Card>
    </Box>
  );
};
