import { Box, Card, Button, Typography } from '@mui/material';

import { PayrollSuccessChart } from './PayrollSuccessChart';

interface CategoryData {
  name: string;
  percentage: string;
  color: string;
}

interface PayrollSummaryViewProps {
  categories: CategoryData[];
  onViewDetails: () => void;
}

export const PayrollSuccessSummaryView = ({
  categories,
  onViewDetails,
}: PayrollSummaryViewProps) => (
  <Card sx={{ p: { xs: 2, sm: 3 }, bgcolor: 'white' }}>
    <Box
      sx={{
        display: 'flex',
        flexDirection: { xs: 'column', sm: 'row' },
        justifyContent: 'space-between',
        alignItems: { xs: 'flex-start', sm: 'center' },
        gap: { xs: 2, sm: 0 },
        mb: 3,
      }}
    >
      <Typography variant="h6" sx={{ fontWeight: 600 }}>
        What Your Company Pays
      </Typography>
      <Button variant="outlined" size="small" onClick={onViewDetails}>
        View Full Report
      </Button>
    </Box>
    <PayrollSuccessChart categories={categories} />
  </Card>
);
