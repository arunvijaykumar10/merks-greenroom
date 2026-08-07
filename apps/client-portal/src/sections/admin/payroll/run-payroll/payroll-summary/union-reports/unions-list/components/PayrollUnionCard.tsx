import type { PayrollUnionSummary } from 'src/pages/admin/payroll/types';

import { useMemo } from 'react';
import { m } from 'framer-motion';

import { Box, Card, Chip, Stack, Button, Typography } from '@mui/material';

import { Iconify } from 'src/components/iconify';

interface PayrollUnionCardProps {
  union: PayrollUnionSummary;
  onView: () => void;
  animationDelay?: number;
}

export const PayrollUnionCard = ({ union, onView, animationDelay = 0 }: PayrollUnionCardProps) => {
  const isSubmitted = useMemo(() => union.status !== 'draft', [union.status]);

  return (
    <m.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: animationDelay, duration: 0.3 }}
    >
      <Card
        sx={{
          p: 3,
          borderRadius: 3,
          transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
          cursor: 'pointer',
          border: '1px solid',
          borderColor: 'grey.300',
          '&:hover': {
            boxShadow: '0 8px 24px rgba(0,0,0,0.12)',
            transform: 'translateY(-2px)',
          },
        }}
      >
        <Stack spacing={3}>
          {/* Header */}
          <Stack direction="row" alignItems="flex-start" justifyContent="space-between">
            <Stack direction="row" alignItems="center" spacing={2}>
              <Box
                sx={{
                  width: 48,
                  height: 48,
                  borderRadius: 2,
                  background: 'linear-gradient(135deg, #3b82f6, #1d4ed8)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <Iconify
                  icon="solar:buildings-2-bold"
                  sx={{
                    width: 24,
                    height: 24,
                    color: 'white',
                  }}
                />
              </Box>
              <Box>
                <Typography variant="h6" sx={{ fontWeight: 700, mb: 0.5 }}>
                  {union.name}
                </Typography>
                <Typography variant="body2" color="text.secondary" sx={{ fontWeight: 500 }}>
                  {union.code}
                </Typography>
              </Box>
            </Stack>

            <Stack direction="row" alignItems="center" spacing={1.5}>
              <Chip
                icon={
                  <Iconify
                    icon={isSubmitted ? 'eva:checkmark-fill' : 'solar:clock-circle-bold'}
                    sx={{ fontSize: '18px !important' }}
                  />
                }
                label={`${union.totals.employees_count} Employees`}
                color="secondary"
                size="medium"
                sx={{
                  fontWeight: 600,
                  borderRadius: 2.5,
                  px: 2,
                  py: 1,
                  height: 36,
                  fontSize: '0.875rem',
                  '& .MuiChip-icon': {
                    fontSize: 18,
                  },
                }}
              />
              <Chip
                icon={
                  <Iconify
                    icon={isSubmitted ? 'eva:checkmark-fill' : 'solar:clock-circle-bold'}
                    sx={{ fontSize: '18px !important' }}
                  />
                }
                label={isSubmitted ? 'Submitted' : 'Pending'}
                color={isSubmitted ? 'success' : 'warning'}
                size="medium"
                sx={{
                  fontWeight: 600,
                  borderRadius: 2.5,
                  px: 2,
                  py: 1,
                  height: 36,
                  fontSize: '0.875rem',
                  '& .MuiChip-icon': {
                    fontSize: 18,
                  },
                }}
              />
            </Stack>
          </Stack>

          {/* Deductions */}

          {/* Summary Cards and Button */}
          <Stack direction="row" alignItems="center" justifyContent="space-between" spacing={2}>
            {union.deductions && union.deductions.length > 0 && (
              <Typography variant="body2" color="text.secondary" sx={{ fontWeight: 500 }}>
                {union.deductions.join(', ')}
              </Typography>
            )}
            <Button
              variant="contained"
              color={isSubmitted ? 'success' : 'primary'}
              startIcon={<Iconify icon="eva:arrow-ios-forward-fill" />}
              onClick={(e) => {
                e.stopPropagation();
                onView();
              }}
              sx={{
                px: 3,
                py: 1.5,
                fontWeight: 600,
                borderRadius: 2,
                textTransform: 'none',
                minWidth: 140,
              }}
            >
              {isSubmitted ? 'View Report' : 'Review & Submit'}
            </Button>
          </Stack>
        </Stack>
      </Card>
    </m.div>
  );
};
