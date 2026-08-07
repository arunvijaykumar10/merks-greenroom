import type {
  PayrollStatus,
  PayrollUnionSummary,
  PayrollUnionSummaryResponse,
} from 'src/pages/admin/payroll/types';

import {
  Box,
  Card,
  Chip,
  Table,
  Button,
  TableRow,
  TableBody,
  TableCell,
  TableHead,
  Typography,
  IconButton,
  TableContainer,
} from '@mui/material';

import { fCurrency } from 'src/utils/format-number';

import { toast } from 'src/components/snackbar';
import { Iconify } from 'src/components/iconify';

interface UnionDetailViewProps {
  unionData: PayrollUnionSummaryResponse;
  selectedUnionId: number;
  isSubmitting: boolean;
  onSubmitUnion: (unionId: number, status: PayrollStatus) => Promise<void>;
  onBackToList: () => void;
}

export const UnionDetailView = ({
  unionData,
  selectedUnionId,
  isSubmitting,
  onSubmitUnion,
  onBackToList,
}: UnionDetailViewProps) => {
  const union = unionData.data.union_summary.find(
    (u: { union: PayrollUnionSummary }) => u.union.id === selectedUnionId
  )?.union;

  if (!union) {
    return (
      <Box sx={{ p: 3, textAlign: 'center' }}>
        <Typography variant="h6" color="text.secondary">
          Union not found
        </Typography>
      </Box>
    );
  }

  const handleSubmitUnion = async (status: PayrollStatus) => {
    try {
      await onSubmitUnion(union.id, status);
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
      <Box sx={{ display: 'flex', alignItems: 'center', mb: 3 }}>
        <IconButton onClick={onBackToList} sx={{ mr: 2 }}>
          <Iconify icon="solar:arrow-left-bold" width={20} />
        </IconButton>
        <Typography variant="h5" sx={{ fontWeight: 600, flexGrow: 1 }}>
          {union.name} - Detailed Report
        </Typography>
        <Chip
          label={union.status || 'Pending'}
          color={getStatusColor(union.status)}
          variant="outlined"
        />
      </Box>

      {/* Summary Cards */}
      <Box
        sx={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
          gap: 3,
          mb: 4,
        }}
      >
        <Card sx={{ p: 3, textAlign: 'center' }}>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
            Total Members
          </Typography>
          <Typography variant="h4" sx={{ fontWeight: 700, color: 'primary.main' }}>
            {union.totals.employees_count || 0}
          </Typography>
        </Card>

        <Card sx={{ p: 3, textAlign: 'center' }}>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
            Total Wages
          </Typography>
          <Typography variant="h4" sx={{ fontWeight: 700, color: 'success.main' }}>
            {fCurrency(union.totals.wages_total || 0)}
          </Typography>
        </Card>

        <Card sx={{ p: 3, textAlign: 'center' }}>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
            Total Deductions
          </Typography>
          <Typography variant="h4" sx={{ fontWeight: 700, color: 'warning.main' }}>
            {fCurrency(
              (union.totals.dues_2_5_percent_total || 0) +
                (union.totals.health_total || 0) +
                (union.totals.pensions_6_percent_total || 0)
            )}
          </Typography>
        </Card>
      </Box>

      {/* Deduction Breakdown */}
      <Card sx={{ mb: 4 }}>
        <Box sx={{ p: 3, borderBottom: '1px solid', borderColor: 'divider' }}>
          <Typography variant="h6" sx={{ fontWeight: 600 }}>
            Deduction Breakdown
          </Typography>
        </Box>
        <TableContainer>
          <Table>
            <TableHead>
              <TableRow>
                <TableCell>Deduction Type</TableCell>
                <TableCell align="right">Rate</TableCell>
                <TableCell align="right">Amount</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              <TableRow>
                <TableCell>Union Dues</TableCell>
                <TableCell align="right">2.5%</TableCell>
                <TableCell align="right" sx={{ fontWeight: 600 }}>
                  {fCurrency(union.totals.dues_2_5_percent_total)}
                </TableCell>
              </TableRow>
              <TableRow>
                <TableCell>Health Fund</TableCell>
                <TableCell align="right">Fixed</TableCell>
                <TableCell align="right" sx={{ fontWeight: 600 }}>
                  {fCurrency(union.totals.health_total)}
                </TableCell>
              </TableRow>
              <TableRow>
                <TableCell>Pension Fund</TableCell>
                <TableCell align="right">6%</TableCell>
                <TableCell align="right" sx={{ fontWeight: 600 }}>
                  {fCurrency(union.totals.pensions_6_percent_total)}
                </TableCell>
              </TableRow>
            </TableBody>
          </Table>
        </TableContainer>
      </Card>

      {/* Action Buttons */}
      {union.status === 'draft' && (
        <Card sx={{ p: 3 }}>
          <Typography variant="h6" sx={{ mb: 3, fontWeight: 600 }}>
            Actions
          </Typography>
          <Box sx={{ display: 'flex', gap: 2, justifyContent: 'flex-end' }}>
            <Button
              variant="outlined"
              color="error"
              onClick={() => handleSubmitUnion('draft')}
              disabled={isSubmitting}
              startIcon={<Iconify icon="solar:close-circle-bold" width={16} />}
            >
              Reject
            </Button>
            <Button
              variant="contained"
              color="success"
              onClick={() => handleSubmitUnion('paid')}
              disabled={isSubmitting}
              startIcon={<Iconify icon="solar:check-circle-bold" width={16} />}
            >
              Approve
            </Button>
          </Box>
        </Card>
      )}
    </Box>
  );
};
