import _ from 'lodash';

import { Box, Avatar, Skeleton } from '@mui/material';

export const PayrollEmployeesSkeleton = () => (
  <Box sx={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
    {/* Fixed Header */}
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
      {/* Title and Search Bar */}
      <Box sx={{ px: 2, minHeight: 64, display: 'flex', alignItems: 'center' }}>
        <Box
          sx={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            width: '100%',
          }}
        >
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
            <Skeleton width={120} height={24} />
            <Skeleton width={80} height={32} sx={{ borderRadius: 2 }} />
          </Box>
          <Skeleton width={250} height={40} sx={{ borderRadius: 1 }} />
        </Box>
      </Box>
    </Box>

    {/* Scrollable Content */}
    <Box sx={{ flex: 1, overflow: 'hidden' }}>
      <Box
        sx={{
          height: 'calc(100vh - 400px)',
          overflow: 'auto',
        }}
      >
        {/* Table with sticky header */}
        <Box sx={{ minWidth: 1200 }}>
          {/* Table Headers - 9 columns matching PayrollEmployeeTable */}
          <Box
            sx={{
              display: 'flex',
              bgcolor: 'background.paper',
              borderBottom: '1px solid',
              borderColor: 'grey.200',
              p: 2,
              position: 'sticky',
              top: 0,
              zIndex: 10,
              minHeight: 56,
              alignItems: 'center',
            }}
          >
            <Skeleton width={24} height={20} sx={{ mr: 2 }} />
            <Skeleton width={220} height={20} sx={{ mr: 2 }} /> {/* Name */}
            <Skeleton width={140} height={20} sx={{ mr: 2 }} /> {/* Rate */}
            <Skeleton width={150} height={20} sx={{ mr: 2 }} /> {/* Hours Worked */}
            <Skeleton width={120} height={20} sx={{ mr: 2 }} /> {/* Increments */}
            <Skeleton width={140} height={20} sx={{ mr: 2 }} /> {/* Total Gross Wages */}
            <Skeleton width={120} height={20} sx={{ mr: 2 }} /> {/* Deductions */}
            <Skeleton width={120} height={20} sx={{ mr: 2 }} /> {/* Allowances */}
            <Skeleton width={140} height={20} sx={{ mr: 2 }} /> {/* Reimbursements */}
            <Skeleton width={160} height={20} /> {/* Total Reimb & Allowances */}
          </Box>

          {/* Table Rows - 72px height matching actual rows */}
          {_.map(_.range(5), (index) => (
            <Box
              key={index}
              sx={{
                display: 'flex',
                borderBottom: '1px solid',
                borderColor: 'grey.200',
                p: 2,
                alignItems: 'center',
                minHeight: 72,
                '&:hover': {
                  bgcolor: 'grey.50',
                },
              }}
            >
              <Skeleton width={24} height={24} sx={{ mr: 2 }} variant="rectangular" />
              <Box sx={{ display: 'flex', alignItems: 'center', mr: 2, width: 220 }}>
                <Avatar sx={{ width: 40, height: 40, mr: 2 }}>
                  <Skeleton variant="circular" width={40} height={40} />
                </Avatar>
                <Box>
                  <Skeleton width={140} height={16} sx={{ mb: 0.5 }} />
                  <Skeleton width={100} height={12} />
                </Box>
              </Box>
              <Skeleton width={120} height={20} sx={{ mr: 2 }} />
              <Skeleton width={80} height={20} sx={{ mr: 2 }} />
              <Skeleton width={100} height={20} sx={{ mr: 2 }} />
              <Skeleton width={120} height={20} sx={{ mr: 2 }} />
              <Skeleton width={100} height={20} sx={{ mr: 2 }} />
              <Skeleton width={100} height={20} sx={{ mr: 2 }} />
              <Skeleton width={120} height={20} sx={{ mr: 2 }} />
              <Skeleton width={140} height={20} />
            </Box>
          ))}
        </Box>
      </Box>
    </Box>

    {/* Fixed Pagination Footer */}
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
        p: 2,
        gap: 2,
        minHeight: 64,
      }}
    >
      <Skeleton width={300} height={36} />
      <Skeleton width={120} height={36} sx={{ borderRadius: '999px' }} />
    </Box>
  </Box>
);
