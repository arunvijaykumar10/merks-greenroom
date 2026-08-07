import _ from 'lodash';

import { Box, Avatar, Skeleton } from '@mui/material';

export const PayrollVendorsSkeleton = () => (
  <Box sx={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
    {/* Header */}
    <Box
      sx={{
        position: 'sticky',
        top: 0,
        zIndex: 100,
        bgcolor: 'background.paper',
        borderRadius: '8px 8px 0 0',
        borderBottom: '1px solid',
        borderColor: 'grey.200',
        boxShadow: '0px 2px 8px rgba(0,0,0,0.08)',
      }}
    >
      <Box sx={{ px: 2, minHeight: 64, display: 'flex', alignItems: 'center' }}>
        <Box
          sx={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            width: '100%',
          }}
        >
          <Box sx={{ display: 'flex', alignItems: 'center' }}>
            <Skeleton width={80} height={24} sx={{ mr: 1 }} />
            <Skeleton width={100} height={32} sx={{ borderRadius: 2 }} />
          </Box>
          <Skeleton width={200} height={40} sx={{ borderRadius: 1 }} />
        </Box>
      </Box>

      {/* Tabs */}
      <Box sx={{ borderTop: '1px solid', borderColor: 'grey.200', px: 2, py: 1 }}>
        <Box sx={{ display: 'flex', gap: 2 }}>
          <Skeleton width={60} height={32} />
          <Skeleton width={80} height={32} />
          <Skeleton width={70} height={32} />
          <Skeleton width={60} height={32} />
          <Skeleton width={90} height={32} />
        </Box>
      </Box>
    </Box>

    {/* Table Content */}
    <Box sx={{ flex: 1, overflow: 'hidden', p: 2 }}>
      <Box sx={{ minWidth: 800 }}>
        {/* Table Header - 3 columns matching PayrollVendorsTable */}
        <Box
          sx={{
            display: 'flex',
            gap: 2,
            mb: 2,
            px: 2,
            minHeight: 56,
            alignItems: 'center',
            borderBottom: '1px solid',
            borderColor: 'grey.200',
          }}
        >
          <Skeleton width={24} height={20} />
          <Skeleton width={250} height={20} /> {/* Name */}
          <Skeleton width={150} height={20} /> {/* Total Pay */}
          <Skeleton width={300} height={20} /> {/* Reimbursements */}
        </Box>

        {/* Table Rows - 72px height matching actual rows */}
        {_.map(_.range(5), (index) => (
          <Box
            key={index}
            sx={{
              display: 'flex',
              gap: 2,
              mb: 1.5,
              px: 2,
              alignItems: 'center',
              minHeight: 72,
              borderBottom: '1px solid',
              borderColor: 'grey.100',
              '&:hover': {
                bgcolor: 'grey.50',
              },
            }}
          >
            <Skeleton width={24} height={24} variant="rectangular" />
            <Box sx={{ display: 'flex', alignItems: 'center', width: 250 }}>
              <Avatar sx={{ width: 40, height: 40, mr: 2 }}>
                <Skeleton variant="circular" width={40} height={40} />
              </Avatar>
              <Box>
                <Skeleton width={160} height={16} sx={{ mb: 0.5 }} />
                <Skeleton width={120} height={12} />
              </Box>
            </Box>
            <Skeleton width={130} height={20} />
            <Skeleton width={280} height={20} />
          </Box>
        ))}
      </Box>
    </Box>

    {/* Pagination */}
    <Box
      sx={{
        position: 'sticky',
        bottom: 0,
        bgcolor: 'background.paper',
        borderTop: '1px solid',
        borderColor: 'grey.200',
        display: 'flex',
        justifyContent: 'flex-end',
        alignItems: 'center',
        borderRadius: '0 0 8px 8px',
        boxShadow: '0px -2px 8px rgba(0,0,0,0.08)',
        minHeight: 64,
        px: 2,
        py: 1,
      }}
    >
      <Skeleton width={200} height={32} />
      <Skeleton width={100} height={32} sx={{ ml: 2, borderRadius: '999px' }} />
    </Box>
  </Box>
);
