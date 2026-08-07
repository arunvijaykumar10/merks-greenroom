import type { Representative, RepresentativeType } from 'src/pages/admin/payees/types';

import React from 'react';

import { Box, Dialog, IconButton, Typography, DialogContent } from '@mui/material';

import { Iconify } from 'src/components/iconify';

import { PayeeDetailsTabView } from '../../PayeeDetailsTabView';

interface PayeeRepresentativeFormProps {
  open: boolean;
  onClose: () => void;
  type: RepresentativeType;
  representative?: Representative | null;
  payeeId: number;
}

export const PayeeRepresentativeForm = ({
  open,
  onClose,
  type,
  representative,
  payeeId,
}: PayeeRepresentativeFormProps) => (
  <Dialog
    open={open}
    maxWidth="xl"
    fullWidth
    slotProps={{
      paper: {
        sx: {
          minHeight: '90vh',
          maxHeight: '95vh',
          display: 'flex',
          flexDirection: 'column',
        },
      },
    }}
  >
    <Box
      sx={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        p: 2,
        borderBottom: 1,
        borderColor: 'divider',
      }}
    >
      <Typography variant="h6">
        {representative ? 'Edit' : 'Add'} {type === 'agent' ? 'Agent' : 'Manager'}
      </Typography>
      <IconButton onClick={onClose}>
        <Iconify icon="mingcute:close-line" />
      </IconButton>
    </Box>
    <DialogContent sx={{ flex: 1, p: 0, overflow: 'hidden' }}>
      <PayeeDetailsTabView
        payeeId={representative?.payee_id}
        isRepresentativeDialog
        principalsPayeeId={payeeId}
        representativeType={type}
        onClose={onClose}
      />
    </DialogContent>
  </Dialog>
);
