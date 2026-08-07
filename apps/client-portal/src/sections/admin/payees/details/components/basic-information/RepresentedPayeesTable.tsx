import type { RepresentedPayee } from 'src/pages/admin/payees/types';

import _ from 'lodash';

import {
  Card,
  Table,
  TableRow,
  TableBody,
  TableCell,
  TableHead,
  Typography,
  TableContainer,
} from '@mui/material';

import { Label } from 'src/components/label';
import { EmptyContent } from 'src/components/empty-content';

interface RepresentedPayeesTableProps {
  representedPayees: RepresentedPayee[];
}

export const RepresentedPayeesTable = ({ representedPayees }: RepresentedPayeesTableProps) => {
  if (!representedPayees?.length) {
    return (
      <Card sx={{ p: 3 }}>
        <Typography variant="h6" sx={{ mb: 2 }}>
          Represented Payees
        </Typography>
        <EmptyContent
          filled
          title="No Represented Payees"
          description="This representative does not have any represented payees yet."
          sx={{ py: 10 }}
        />
      </Card>
    );
  }

  return (
    <Card sx={{ p: 3 }}>
      <Typography variant="h6" sx={{ mb: 3 }}>
        Represented Payees ({representedPayees.length})
      </Typography>

      <TableContainer sx={{ overflowX: 'auto' }}>
        <Table sx={{ minWidth: 800 }}>
          <TableHead>
            <TableRow>
              <TableCell sx={{ minWidth: 150 }}>Name</TableCell>
              <TableCell sx={{ minWidth: 200 }}>Email</TableCell>
              <TableCell sx={{ minWidth: 100 }}>Type</TableCell>
              <TableCell sx={{ minWidth: 120 }}>Onboarding Status</TableCell>
              <TableCell sx={{ minWidth: 180 }}>Check Authorization Received</TableCell>
              <TableCell align="right" sx={{ minWidth: 120 }}>
                Performance Fee
              </TableCell>
              <TableCell align="right" sx={{ minWidth: 120 }}>
                Rehearsal Fee
              </TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {representedPayees.map((payee) => (
              <TableRow key={payee.id} hover>
                <TableCell>
                  <Typography variant="body2" fontWeight={500}>
                    {payee.name}
                  </Typography>
                </TableCell>

                <TableCell>
                  <Typography variant="body2" color="text.secondary">
                    {payee.email}
                  </Typography>
                </TableCell>

                <TableCell>
                  <Label variant="soft" color="info">
                    {_.capitalize(payee.representative_type)}
                  </Label>
                </TableCell>

                <TableCell>
                  <Label variant="soft" color={payee.onboarded ? 'success' : 'error'}>
                    {payee.onboarded ? 'Onboarded' : 'Not Onboarded'}
                  </Label>
                </TableCell>

                <TableCell>
                  <Label variant="soft" color={payee.has_check_authorization ? 'success' : 'error'}>
                    {payee.has_check_authorization ? 'Received' : 'Not Received'}
                  </Label>
                </TableCell>

                <TableCell align="right">
                  <Typography variant="body2">
                    {payee.fee_performance_percentage
                      ? `${payee.fee_performance_percentage}%`
                      : '-'}
                  </Typography>
                </TableCell>

                <TableCell align="right">
                  <Typography variant="body2">
                    {payee.fee_rehearsal_percentage ? `${payee.fee_rehearsal_percentage}%` : '-'}
                  </Typography>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </TableContainer>
    </Card>
  );
};
