import { Box } from '@mui/material';

import { SectionLayout } from './SectionLayout';

interface LoadingSkeletonProps {
  title?: string;
}

export const LoadingSkeleton = ({ title = '' }: LoadingSkeletonProps) => (
  <SectionLayout title={title} isLoading>
    <Box />
  </SectionLayout>
);
