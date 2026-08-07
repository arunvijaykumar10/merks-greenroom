import type { Representative } from 'src/pages/admin/payees/types';

import {
  Box,
  Table,
  Stack,
  TableRow,
  TableBody,
  TableCell,
  TableHead,
  Typography,
  IconButton,
  TableContainer,
} from '@mui/material';

import { Label } from 'src/components/label';
import { Iconify } from 'src/components/iconify';
import { EmptyContent } from 'src/components/empty-content';

import { TableSectionLayout } from '../shared';

interface PayeeRepresentativeTableProps {
  title: string;
  representatives: Representative[];
  emptyMessage: string;
  addButtonText: string;
  isComplete?: boolean;
  representativeType: 'agent' | 'manager';
  onAdd?: () => void;
  onEdit: (rep: Representative) => void;
  onDelete: (id: number) => void;
}

export const PayeeRepresentativeTable = ({
  title,
  representatives,
  emptyMessage,
  addButtonText,
  isComplete,
  representativeType,
  onAdd,
  onEdit,
  onDelete,
}: PayeeRepresentativeTableProps) => {
  const renderFeeLabel = (
    percentage: string | number | null | undefined,
    color: 'primary' | 'secondary'
  ) => (
    <Label variant="soft" color={color}>
      {percentage ? `${percentage}%` : '-'}
    </Label>
  );

  return (
    <TableSectionLayout
      title={title}
      addButtonText={addButtonText}
      isComplete={isComplete}
      onAdd={onAdd}
    >
      {representatives.length > 0 ? (
        <TableContainer sx={{ overflow: 'auto' }}>
          <Table sx={{ minWidth: 800 }}>
            <TableHead>
              <TableRow sx={{ bgcolor: 'background.neutral' }}>
                <TableCell sx={{ minWidth: 200, fontWeight: 600 }}>Agency Name</TableCell>
                <TableCell sx={{ minWidth: 120, fontWeight: 600 }}>Onboarded</TableCell>
                <TableCell sx={{ minWidth: 140, fontWeight: 600 }}>Authorized to Act</TableCell>
                {representativeType === 'agent' && (
                  <TableCell sx={{ minWidth: 160, fontWeight: 600 }}>Check Authorization</TableCell>
                )}
                <TableCell sx={{ minWidth: 140, fontWeight: 600 }}>Rehearsal Fee</TableCell>
                <TableCell sx={{ minWidth: 140, fontWeight: 600 }}>Performance Fee</TableCell>
                <TableCell sx={{ minWidth: 100, fontWeight: 600, textAlign: 'center' }}>
                  Actions
                </TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {representatives.map((rep) => (
                <TableRow key={rep.id} sx={{ '&:hover': { bgcolor: 'action.hover' } }}>
                  <TableCell sx={{ verticalAlign: 'middle', py: 2 }}>
                    <Box>
                      <Typography variant="body2" sx={{ fontWeight: 600 }}>
                        {rep.agency_name || '-'}
                      </Typography>
                      <Typography variant="caption" color="text.secondary">
                        {rep.email || '-'}
                      </Typography>
                      {rep.fein && (
                        <Typography
                          variant="caption"
                          color="text.secondary"
                          sx={{ display: 'block' }}
                        >
                          EIN: {rep.fein}
                        </Typography>
                      )}
                    </Box>
                  </TableCell>
                  <TableCell sx={{ verticalAlign: 'middle', py: 2 }}>
                    <Label variant="soft" color={rep.onboarded ? 'success' : 'error'}>
                      {rep.onboarded ? 'Onboarded' : 'Not Onboarded'}
                    </Label>
                  </TableCell>
                  <TableCell sx={{ verticalAlign: 'middle', py: 2 }}>
                    <Label variant="soft" color={rep.authorized_to_act ? 'success' : 'error'}>
                      {rep.authorized_to_act ? 'Authorized' : 'Not Authorized'}
                    </Label>
                  </TableCell>
                  {representativeType === 'agent' && (
                    <TableCell sx={{ verticalAlign: 'middle', py: 2 }}>
                      <Label
                        variant="soft"
                        color={rep.check_authorization_received ? 'success' : 'info'}
                      >
                        {rep.check_authorization_received ? 'Received' : 'Not Received'}
                      </Label>
                    </TableCell>
                  )}
                  <TableCell sx={{ verticalAlign: 'middle', py: 2 }}>
                    {renderFeeLabel(rep.fee_rehearsal_percentage, 'secondary')}
                  </TableCell>
                  <TableCell sx={{ verticalAlign: 'middle', py: 2 }}>
                    {renderFeeLabel(rep.fee_performance_percentage, 'primary')}
                  </TableCell>

                  <TableCell sx={{ verticalAlign: 'middle', py: 2, textAlign: 'center' }}>
                    <Stack direction="row" spacing={1} justifyContent="center">
                      <IconButton
                        size="small"
                        onClick={() => onEdit(rep)}
                        sx={{ color: 'primary.main' }}
                      >
                        <Iconify icon="solar:pen-bold" width={18} />
                      </IconButton>
                      <IconButton size="small" color="error" onClick={() => onDelete(rep.id)}>
                        <Iconify icon="solar:trash-bin-trash-bold" width={18} />
                      </IconButton>
                    </Stack>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      ) : (
        <EmptyContent title={emptyMessage} sx={{ py: 2 }} />
      )}
    </TableSectionLayout>
  );
};
