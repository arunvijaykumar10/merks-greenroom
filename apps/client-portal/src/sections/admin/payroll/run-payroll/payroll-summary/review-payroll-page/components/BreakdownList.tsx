import type { ReactElement } from 'react';
import type { BreakdownItem } from 'src/pages/admin/payroll/types';

import _ from 'lodash';

import { Box, Tooltip, Typography } from '@mui/material';

import { fCurrency } from 'src/utils/format-number';

interface BreakdownListProps {
  breakdowns: BreakdownItem[];
}

export const BreakdownList = ({ breakdowns }: BreakdownListProps): ReactElement => (
  <Box sx={{ bgcolor: 'grey.50' }}>
    <Box
      sx={{
        px: 3,
        py: 1.5,
        bgcolor: 'background.paper',
        borderBottom: '1px solid',
        borderColor: 'divider',
      }}
    >
      <Typography variant="body2" fontWeight={600}>
        Breakdown Details
      </Typography>
    </Box>
    <Box sx={{ p: 2 }}>
      {_.map(breakdowns, (item: BreakdownItem, index: number) => (
        <Box key={index}>
          <Box
            sx={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              py: 1.5,
              px: 2,
              borderRadius: 1,
              bgcolor: 'background.paper',
              mb: index < breakdowns.length - 1 ? 1 : 0,
              border: '1px solid',
              borderColor: 'divider',
              transition: 'all 0.2s ease-in-out',
              '&:hover': {
                bgcolor: 'action.hover',
                transform: 'translateY(-1px)',
                boxShadow: 1,
              },
            }}
          >
            <Tooltip title={(item.category?.length ?? 0) > 15 ? item.category : ''} arrow>
              <Typography
                variant="body2"
                fontWeight={500}
                sx={{
                  maxWidth: '200px',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                  whiteSpace: 'nowrap',
                }}
              >
                {item.category}
              </Typography>
            </Tooltip>
            <Typography variant="body2" fontWeight={600}>
              {fCurrency(item.amount)}
            </Typography>
          </Box>
        </Box>
      ))}
    </Box>
  </Box>
);
