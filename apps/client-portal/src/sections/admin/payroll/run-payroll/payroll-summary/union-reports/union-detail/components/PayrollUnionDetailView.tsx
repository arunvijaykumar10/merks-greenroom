import type { PayrollUnionSummary } from 'src/pages/admin/payroll/types';

import { Box, Card, Stack, Button, Typography, IconButton } from '@mui/material';

import { Iconify } from 'src/components/iconify';

import { PayrollUnionEmployeeTable } from './PayrollUnionEmployeeTable';

interface PayrollUnionDetailViewProps {
  union: PayrollUnionSummary;
  onBack: () => void;
  onSubmit?: () => void;
  isSubmitting?: boolean;
}

export const PayrollUnionDetailView = ({
  union,
  onBack,
  onSubmit,
  isSubmitting,
}: PayrollUnionDetailViewProps) => (
  <Box sx={{ p: 2 }}>
    {/* Header */}
    <Card
      data-testid="union-detail-header"
      sx={{
        position: 'sticky',
        top: 0,
        zIndex: 10,
        p: 2,
        mb: 2,
        borderRadius: 3,
        border: '1px solid',
        borderColor: 'grey.300',
      }}
    >
      {/* Main Content Row */}
      <Stack direction="row" alignItems="center" justifyContent="space-between">
        {/* Left Side - Back Button + Union Info */}
        <Stack direction="row" alignItems="center" spacing={2}>
          <IconButton
            onClick={onBack}
            size="small"
            sx={{
              bgcolor: 'success.lighter',
              color: 'success.main',
              width: 32,
              height: 32,
              '&:hover': {
                bgcolor: 'success.light',
              },
            }}
          >
            <Iconify icon="eva:arrow-ios-back-fill" width={16} />
          </IconButton>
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
              icon="solar:buildings-bold"
              sx={{
                width: 24,
                height: 24,
                color: 'white',
              }}
            />
          </Box>
          <Box>
            <Typography variant="h6" sx={{ fontWeight: 700, mb: 0.25 }}>
              {union.name} ({union.code})
            </Typography>
            {union.deductions && union.deductions.length > 0 && (
              <Typography variant="body2" color="text.secondary">
                {union.deductions.join(', ')}
              </Typography>
            )}
          </Box>
        </Stack>

        {/* Right Side - Submit Button */}
        {union.status === 'draft' && onSubmit && (
          <Button
            variant="contained"
            size="large"
            onClick={onSubmit}
            disabled={isSubmitting}
            startIcon={
              isSubmitting ? (
                <Iconify icon="solar:refresh-bold" sx={{ animation: 'spin 1s linear infinite' }} />
              ) : (
                <Iconify icon="solar:check-circle-bold" />
              )
            }
            sx={{
              px: 4,
              py: 1.5,
              borderRadius: 2,
              fontWeight: 600,
              textTransform: 'none',
              bgcolor: 'success.main',
              boxShadow: '0 4px 12px rgba(34, 197, 94, 0.3)',
              '&:hover': {
                bgcolor: 'success.dark',
                boxShadow: '0 6px 16px rgba(34, 197, 94, 0.4)',
              },
              '&:disabled': {
                bgcolor: 'success.lighter',
                color: 'success.main',
              },
            }}
          >
            {isSubmitting ? 'Submitting...' : 'Submit Report'}
          </Button>
        )}
      </Stack>
    </Card>

    {/* Employee Table */}
    <PayrollUnionEmployeeTable union={union} />
  </Box>
);
