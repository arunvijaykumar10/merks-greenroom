import {
  Box,
  Table,
  Paper,
  TableRow,
  Skeleton,
  TableBody,
  TableCell,
  TableHead,
  TableContainer,
} from '@mui/material';

import { HorizontalScrollBar } from 'src/components/scrollbar/HorizontalScrollBar';

import { getCellWidth } from '../utils/cellWidths';

type CellWidthType = 'type' | 'rate' | 'unit' | 'amount' | 'code';

const SkeletonCell = ({
  width,
  skeletonWidth,
  borderRight,
}: {
  width: CellWidthType;
  skeletonWidth: string;
  borderRight?: boolean;
}) => (
  <TableCell
    sx={{
      width: getCellWidth(width),
      p: 1,
      ...(borderRight && { borderRight: '2px solid rgba(0, 0, 0, 0.3)' }),
    }}
  >
    <Skeleton variant="text" width={skeletonWidth} height={20} />
  </TableCell>
);

export const PayrollDetailsSkeleton = ({ layoutHeight }: { layoutHeight: number }) => {
  const renderDepartment = (employeeCount: number) => (
    <>
      {/* Department Header */}
      <TableRow>
        <TableCell colSpan={13} sx={{ p: 1.5, bgcolor: 'grey.100' }}>
          <Skeleton variant="text" width="200px" height={20} />
        </TableCell>
      </TableRow>

      {/* Job Title */}
      <TableRow>
        <TableCell colSpan={13} sx={{ p: 1, bgcolor: 'grey.50' }}>
          <Skeleton variant="text" width="300px" height={18} />
        </TableCell>
      </TableRow>

      {/* Employee Rows */}
      {Array.from({ length: employeeCount }, (_, i) => (
        <TableRow key={i}>
          <TableCell sx={{ p: 1 }}>
            <Skeleton variant="text" width="120px" height={16} />
          </TableCell>
          {Array.from({ length: 12 }, (__, idx) => (
            <TableCell key={idx} sx={{ p: 1 }}>
              <Skeleton variant="text" width="60%" height={16} />
            </TableCell>
          ))}
        </TableRow>
      ))}

      {/* Department Total */}
      <TableRow sx={{ bgcolor: 'primary.lighter' }}>
        <TableCell sx={{ p: 1 }}>
          <Skeleton variant="text" width="150px" height={18} />
        </TableCell>
        {Array.from({ length: 12 }, (__, idx) => (
          <TableCell key={idx} sx={{ p: 1 }}>
            <Skeleton variant="text" width="60%" height={18} />
          </TableCell>
        ))}
      </TableRow>
    </>
  );

  return (
    <>
      <HorizontalScrollBar>
        <TableContainer
          component={Paper}
          sx={{
            height: `calc(100vh - ${layoutHeight}px)`,
            overflow: 'auto',
          }}
        >
          <Table
            stickyHeader
            size="small"
            sx={{
              width: '100%',
              '& .MuiTableCell-root': {
                borderBottom: '1px solid rgba(224, 224, 224, 1)',
                fontSize: '0.875rem',
              },
            }}
          >
            <TableHead>
              <TableRow>
                {/* Wages - 5 columns */}
                <SkeletonCell width="type" skeletonWidth="80%" />
                <SkeletonCell width="rate" skeletonWidth="60%" />
                <SkeletonCell width="unit" skeletonWidth="40%" />
                <SkeletonCell width="amount" skeletonWidth="70%" />
                <SkeletonCell width="code" skeletonWidth="50%" borderRight />

                {/* Deductions/Additions - 3 columns */}
                <SkeletonCell width="type" skeletonWidth="80%" />
                <SkeletonCell width="amount" skeletonWidth="70%" />
                <SkeletonCell width="code" skeletonWidth="50%" borderRight />

                {/* Taxes - 2 columns */}
                <SkeletonCell width="type" skeletonWidth="80%" />
                <SkeletonCell width="amount" skeletonWidth="70%" borderRight />

                {/* Net Pay - 1 column */}
                <SkeletonCell width="amount" skeletonWidth="70%" borderRight />

                {/* Fringe - 2 columns */}
                <SkeletonCell width="type" skeletonWidth="80%" />
                <SkeletonCell width="amount" skeletonWidth="70%" />
              </TableRow>
            </TableHead>
            <TableBody>
              {renderDepartment(3)}
              {renderDepartment(2)}

              {/* Summary Row */}
              <TableRow sx={{ bgcolor: 'primary.dark' }}>
                <TableCell sx={{ p: 1 }}>
                  <Skeleton
                    variant="text"
                    width="100px"
                    height={18}
                    sx={{ bgcolor: 'rgba(255,255,255,0.3)' }}
                  />
                </TableCell>
                {Array.from({ length: 12 }, (__, idx) => (
                  <TableCell key={idx} sx={{ p: 1 }}>
                    <Skeleton
                      variant="text"
                      width="60%"
                      height={18}
                      sx={{ bgcolor: 'rgba(255,255,255,0.3)' }}
                    />
                  </TableCell>
                ))}
              </TableRow>
            </TableBody>
          </Table>
        </TableContainer>
      </HorizontalScrollBar>

      <Box
        sx={{
          display: 'flex',
          justifyContent: 'flex-end',
          alignItems: 'center',
          pt: 1.5,
          px: 1,
          bgcolor: 'background.paper',
          borderTop: '1px solid',
          borderColor: 'divider',
          borderRadius: '0 0 8px 8px',
        }}
      >
        <Skeleton variant="rounded" width={100} height={32} />
      </Box>
    </>
  );
};
