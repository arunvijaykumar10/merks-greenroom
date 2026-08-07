import type { ReactNode } from 'react';

import { Box, Stack, Button, Popover, Typography } from '@mui/material';

interface CrudFormPopoverProps {
  open: boolean;
  anchorEl: HTMLElement | null;
  onClose: () => void;
  title: string;
  isSubmitting: boolean;
  onAdd: () => void;
  children: ReactNode;
}

export const CrudFormPopover = ({
  open,
  anchorEl,
  onClose,
  title,
  isSubmitting,
  onAdd,
  children,
}: CrudFormPopoverProps) => (
  <Popover
    open={open}
    anchorEl={anchorEl}
    onClose={onClose}
    anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
    transformOrigin={{ vertical: 'top', horizontal: 'right' }}
  >
    <Box sx={{ p: 3, minWidth: 300 }}>
      <Typography variant="h6" sx={{ mb: 2 }}>
        {title}
      </Typography>
      {children}
      <Stack direction="row" spacing={1} sx={{ mt: 2 }}>
        <Button onClick={onClose} size="small" disabled={isSubmitting}>
          Cancel
        </Button>
        <Button onClick={onAdd} variant="contained" size="small" disabled={isSubmitting}>
          Add
        </Button>
      </Stack>
    </Box>
  </Popover>
);
