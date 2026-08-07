import type { PayrollStatus, PayrollUnionSummaryResponse } from 'src/pages/admin/payroll/types';

import { Box, Card, Chip, Button, Typography } from '@mui/material';

import { fCurrency } from 'src/utils/format-number';

import { toast } from 'src/components/snackbar';
import { Iconify } from 'src/components/iconify';

interface UnionListViewProps {
  unionData: PayrollUnionSummaryResponse;
  isSubmitting: boolean;
  onSubmitUnion: (unionId: number, status: PayrollStatus) => Promise<void>;
  onViewDetails: (unionId: number) => void;
}

export const UnionListView = ({
  unionData,
  isSubmitting,
  onSubmitUnion,
  onViewDetails,
}: UnionListViewProps) => {
  const handleSubmitUnion = async (unionId: number, status: PayrollStatus) => {
    try {
      await onSubmitUnion(unionId, status);
      toast.success(`Union summary ${status} successfully`);
    } catch {
      toast.error(`Failed to ${status} union summary`);
    }
  };
  const getStatusColor = (status: string) => {
    if (status === 'paid') return 'success';
    if (status === 'draft') return 'warning';
    return 'default';
  };

  return (
    <Box sx={{ p: 3 }}>
      <Typography variant="h5" sx={{ mb: 3, fontWeight: 600 }}>
        Union Reports
      </Typography>

      {unionData.data.union_summary.map(({ union }) => (
        <Card key={union.id} sx={{ p: 3, mb: 3 }}>
          <Box
            sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}
          >
            <Typography variant="h6" sx={{ fontWeight: 600 }}>
              {union.name}
            </Typography>
            <Box sx={{ display: 'flex', gap: 1, alignItems: 'center' }}>
              <Chip
                label={union.status || 'Pending'}
                color={getStatusColor(union.status)}
                variant="outlined"
              />
              <Button
                variant="outlined"
                size="small"
                onClick={() => onViewDetails(union.id)}
                startIcon={<Iconify icon="solar:eye-bold" width={16} />}
                sx={{ ml: 1 }}
              >
                View Details
              </Button>
            </Box>
          </Box>

          <Box sx={{ display: 'flex', gap: 3, mb: 3, flexWrap: 'wrap' }}>
            <Box
              sx={{ textAlign: 'center', p: 2, bgcolor: 'grey.50', borderRadius: 1, minWidth: 120 }}
            >
              <Typography variant="body2" color="text.secondary">
                Total Members
              </Typography>
              <Typography variant="h5" sx={{ fontWeight: 700 }}>
                {union.totals.employees_count || 0}
              </Typography>
            </Box>

            <Box
              sx={{ textAlign: 'center', p: 2, bgcolor: 'grey.50', borderRadius: 1, minWidth: 120 }}
            >
              <Typography variant="body2" color="text.secondary">
                Total Wages
              </Typography>
              <Typography variant="h5" sx={{ fontWeight: 700 }}>
                {fCurrency(union.totals.wages_total || 0)}
              </Typography>
            </Box>

            <Box
              sx={{ textAlign: 'center', p: 2, bgcolor: 'grey.50', borderRadius: 1, minWidth: 120 }}
            >
              <Typography variant="body2" color="text.secondary">
                Union Deductions
              </Typography>
              <Typography variant="h5" sx={{ fontWeight: 700 }}>
                {fCurrency(
                  (union.totals.dues_2_5_percent_total || 0) +
                    (union.totals.health_total || 0) +
                    (union.totals.pensions_6_percent_total || 0)
                )}
              </Typography>
            </Box>
          </Box>

          <Box sx={{ mb: 3 }}>
            <Typography variant="subtitle1" sx={{ mb: 2, fontWeight: 600 }}>
              Deduction Breakdown
            </Typography>
            <Box sx={{ display: 'flex', gap: 2, flexWrap: 'wrap' }}>
              <Box sx={{ p: 1.5, bgcolor: 'background.neutral', borderRadius: 1, minWidth: 100 }}>
                <Typography variant="caption" color="text.secondary">
                  DUES (2.5%)
                </Typography>
                <Typography variant="body2" sx={{ fontWeight: 600 }}>
                  {fCurrency(union.totals.dues_2_5_percent_total)}
                </Typography>
              </Box>
              <Box sx={{ p: 1.5, bgcolor: 'background.neutral', borderRadius: 1, minWidth: 100 }}>
                <Typography variant="caption" color="text.secondary">
                  HEALTH
                </Typography>
                <Typography variant="body2" sx={{ fontWeight: 600 }}>
                  {fCurrency(union.totals.health_total)}
                </Typography>
              </Box>
              <Box sx={{ p: 1.5, bgcolor: 'background.neutral', borderRadius: 1, minWidth: 100 }}>
                <Typography variant="caption" color="text.secondary">
                  PENSION (6%)
                </Typography>
                <Typography variant="body2" sx={{ fontWeight: 600 }}>
                  {fCurrency(union.totals.pensions_6_percent_total)}
                </Typography>
              </Box>
            </Box>
          </Box>

          {union.status === 'draft' && (
            <Box sx={{ display: 'flex', gap: 2, justifyContent: 'flex-end' }}>
              <Button
                variant="outlined"
                color="error"
                onClick={() => handleSubmitUnion(union.id, 'draft')}
                disabled={isSubmitting}
              >
                Reject
              </Button>
              <Button
                variant="contained"
                color="success"
                onClick={() => handleSubmitUnion(union.id, 'paid')}
                disabled={isSubmitting}
              >
                Approve
              </Button>
            </Box>
          )}
        </Card>
      ))}
    </Box>
  );
};
