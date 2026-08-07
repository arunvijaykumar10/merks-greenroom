import type { PayrollUnionSummary } from 'src/pages/admin/payroll/types';

import { Box, Fade, Stack } from '@mui/material';

import { PayrollUnionCard } from './PayrollUnionCard';
import { PayrollUnionEmptyState } from './PayrollUnionEmptyState';
import { PayrollUnionCardSkeleton } from './PayrollUnionCardSkeleton';

interface PayrollUnionListViewProps {
  unions: PayrollUnionSummary[];
  onViewUnion: (union: PayrollUnionSummary) => void;
  isLoading?: boolean;
}

export const PayrollUnionListView = ({
  unions,
  onViewUnion,
  isLoading = false,
}: PayrollUnionListViewProps) => {
  if (isLoading) {
    return (
      <Box sx={{ p: 3 }}>
        <Stack spacing={3}>
          {['union-skeleton-1', 'union-skeleton-2'].map((skeletonId) => (
            <PayrollUnionCardSkeleton key={skeletonId} />
          ))}
        </Stack>
      </Box>
    );
  }
  if (unions.length === 0) {
    return <PayrollUnionEmptyState />;
  }

  return (
    <Box sx={{ p: 3 }}>
      <Stack spacing={3}>
        {unions.map((union, index) => (
          <Fade in timeout={300 + index * 100} key={union.id}>
            <Box>
              <PayrollUnionCard
                union={union}
                onView={() => onViewUnion(union)}
                animationDelay={index * 0.05}
              />
            </Box>
          </Fade>
        ))}
      </Stack>
    </Box>
  );
};
