import type { ReactNode } from 'react';

import Box from '@mui/material/Box';

// ----------------------------------------------------------------------

type Props = Readonly<{
  children: ReactNode;
}>;

export function TableToolbarContainer({ children }: Props) {
  return (
    <Box
      sx={{
        p: 2.5,
        gap: 2,
        display: 'flex',
        pr: { xs: 2.5, md: 1 },
        flexDirection: { xs: 'column', md: 'row' },
        alignItems: { xs: 'flex-end', md: 'center' },
      }}
    >
      {children}
    </Box>
  );
}

export function TableToolbarSearchBox({ children }: Props) {
  return (
    <Box
      sx={{
        gap: 2,
        width: 1,
        flexGrow: 1,
        display: 'flex',
        alignItems: 'center',
      }}
    >
      {children}
    </Box>
  );
}
