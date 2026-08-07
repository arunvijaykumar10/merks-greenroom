import type { ReactNode } from 'react';

import { Box, Stack } from '@mui/material';

interface TabContentLayoutProps {
  children: ReactNode;
}

export const TabContentLayout = ({ children }: TabContentLayoutProps) => (
  <Box sx={{ maxWidth: '100%' }}>
    <Stack spacing={3}>{children}</Stack>
  </Box>
);
