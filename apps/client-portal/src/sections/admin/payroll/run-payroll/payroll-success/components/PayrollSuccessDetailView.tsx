import type { PayrollGrandTotals } from 'src/pages/admin/payroll/types';

import { Box, Card, Button } from '@mui/material';

import { Iconify } from 'src/components/iconify';

import { PayrollReviewPaymentBreakdown } from '../../payroll-summary/review-payroll-page/components';

interface PayrollDetailViewProps {
  grandTotals: PayrollGrandTotals;
  onBack: () => void;
}

export const PayrollSuccessDetailView = ({ grandTotals, onBack }: PayrollDetailViewProps) => (
  <Card sx={{ bgcolor: 'white', boxShadow: 3, borderRadius: 2 }}>
    <Box
      sx={{
        p: 3,
        borderBottom: '1px solid',
        borderColor: 'divider',
        bgcolor: 'grey.50',
      }}
    >
      <Button
        variant="text"
        onClick={onBack}
        sx={{
          fontWeight: 600,
          color: 'primary.main',
          '&:hover': {
            bgcolor: 'primary.50',
          },
        }}
        startIcon={<Iconify icon="eva:arrow-ios-back-fill" />}
      >
        Back to Summary
      </Button>
    </Box>
    <Box sx={{ p: 3 }}>
      <PayrollReviewPaymentBreakdown grandTotals={grandTotals} showCard={false} />
    </Box>
  </Card>
);
