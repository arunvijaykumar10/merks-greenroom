import type { ReactNode } from 'react';

import { Box, Tooltip, IconButton } from '@mui/material';

import { Iconify } from 'src/components/iconify';

interface UnionTransitionAlertProps {
  isUnionTransitionPending: boolean;
  unionTransitionMessage: string;
  effectiveDate?: string | null;
}

export const UnionTransitionAlert = ({
  isUnionTransitionPending,
  unionTransitionMessage,
  effectiveDate,
}: UnionTransitionAlertProps): ReactNode => (
  <Tooltip
    title={
      <Box
        sx={{
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          textAlign: 'center',
        }}
      >
        <Box
          sx={{
            p: 2.5,
            minWidth: 450,
            maxWidth: 600,
            bgcolor: 'background.paper',
            borderRadius: 2,
            boxShadow: '0 8px 32px rgba(0,0,0,0.12)',
            border: '1px solid',
            borderColor: isUnionTransitionPending ? 'error.light' : 'success.light',
          }}
        >
          <Box
            sx={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 2,
            }}
          >
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, flex: 1 }}>
              <Iconify
                icon={
                  isUnionTransitionPending
                    ? 'solar:danger-triangle-bold'
                    : 'solar:check-circle-bold'
                }
                width={20}
                height={20}
                sx={{
                  color: isUnionTransitionPending ? 'error.main' : 'success.main',
                  flexShrink: 0,
                }}
              />
              <Box sx={{ flex: 1 }}>
                <Box
                  sx={{
                    fontSize: '0.875rem',
                    fontWeight: 600,
                    color: isUnionTransitionPending ? 'error.main' : 'success.main',
                    mb: 0.5,
                  }}
                >
                  {isUnionTransitionPending
                    ? 'Union Configuration Update Required'
                    : 'Union Transition Complete'}
                </Box>
                <Box
                  sx={{
                    fontSize: '0.8125rem',
                    color: 'text.secondary',
                    lineHeight: 1.4,
                  }}
                >
                  {unionTransitionMessage}
                </Box>
              </Box>
            </Box>
            {effectiveDate && (
              <Box
                sx={{
                  px: 1.5,
                  py: 0.75,
                  fontSize: '0.75rem',
                  fontWeight: 600,
                  borderRadius: 1,
                  bgcolor: isUnionTransitionPending ? 'error.main' : 'success.main',
                  color: 'white',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 0.5,
                  flexShrink: 0,
                  whiteSpace: 'nowrap',
                }}
              >
                <Iconify icon="solar:calendar-bold" width={12} height={12} />
                Effective Date: {effectiveDate}
              </Box>
            )}
          </Box>
        </Box>
      </Box>
    }
    placement="left"
    arrow
    slotProps={{
      tooltip: {
        sx: {
          bgcolor: 'transparent',
          p: 0,
          maxWidth: 'none',
        },
      },
    }}
  >
    <IconButton
      color={isUnionTransitionPending ? 'error' : 'success'}
      sx={{
        width: 35,
        height: 35,
        bgcolor: isUnionTransitionPending ? 'error.lighter' : 'success.lighter',
        border: '1px solid',
        borderColor: isUnionTransitionPending ? 'error.light' : 'success.light',
        borderRadius: 2,
        '&:hover': {
          bgcolor: isUnionTransitionPending ? 'error.light' : 'success.light',
          borderColor: isUnionTransitionPending ? 'error.main' : 'success.main',
          transform: 'scale(1.05)',
        },
        transition: 'all 0.2s ease-in-out',
        '& .iconify': {
          width: 26,
          height: 26,
        },
      }}
    >
      <Iconify icon="solar:danger-triangle-bold" />
    </IconButton>
  </Tooltip>
);
