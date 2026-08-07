import type { TableHeadCellProps } from 'src/components/table';
import type { PayrollLineItemData } from 'src/pages/admin/payroll/types';

import _ from 'lodash';

import {
  Box,
  Chip,
  Card,
  Table,
  Stack,
  alpha,
  Button,
  Avatar,
  TableRow,
  Checkbox,
  TableBody,
  TableCell,
  Typography,
  CardHeader,
  TableContainer,
  CircularProgress,
} from '@mui/material';

import { Label } from 'src/components/label';
import { Iconify } from 'src/components/iconify';
import { TableHeadCustom, TableSelectedAction } from 'src/components/table';

interface SuperAdminPayeesTableProps {
  payees: PayrollLineItemData[];
  isLoading: boolean;
  hasError: boolean;
  selectedPayees: number[];
  onSelectPayees: (payeeIds: number[]) => void;
  onPayeeAction: (payee: PayrollLineItemData) => void;
  onBulkPaymentAction: (lineItemIds: number[]) => void;
}

const TABLE_HEAD: TableHeadCellProps[] = [
  { id: 'payee', label: 'Payee' },
  { id: 'type', label: 'Type' },
  { id: 'status', label: 'Status' },
  { id: 'net_pay', label: 'Net Pay', align: 'right' },
  { id: 'action', label: 'Action', align: 'center' },
];

const getInitials = (name: string) =>
  _.toUpper(
    _.join(
      _.map(_.words(name), (w) => w[0]),
      ''
    )
  ).slice(0, 2);

export function SuperAdminPayeesTable({
  payees,
  isLoading,
  hasError,
  selectedPayees,
  onSelectPayees,
  onPayeeAction,
  onBulkPaymentAction,
}: Readonly<SuperAdminPayeesTableProps>) {
  const unpaidPayees = payees.filter((p) => !p.paid);
  const allPayeesPaid = unpaidPayees.length === 0;

  const handleSelectAll = (checked: boolean) => {
    onSelectPayees(checked ? unpaidPayees.map((p) => p.id) : []);
  };

  const handleSelectPayee = (payeeId: number) => {
    const newSelection = selectedPayees.includes(payeeId)
      ? selectedPayees.filter((id) => id !== payeeId)
      : [...selectedPayees, payeeId];
    onSelectPayees(newSelection);
  };

  const handlePaySelectedClick = () => {
    onBulkPaymentAction(selectedPayees);
  };

  if (isLoading) {
    return (
      <Card sx={{ borderRadius: 2, boxShadow: 2 }}>
        <CardHeader title="Payees" />
        <Box display="flex" alignItems="center" justifyContent="center" py={8}>
          <Stack direction="row" spacing={2} alignItems="center">
            <CircularProgress size={32} />
            <Typography variant="h6" color="text.secondary">
              Loading payees...
            </Typography>
          </Stack>
        </Box>
      </Card>
    );
  }

  if (hasError) {
    return (
      <Card sx={{ borderRadius: 2, boxShadow: 2 }}>
        <CardHeader title="Payees" />
        <Box display="flex" flexDirection="column" alignItems="center" py={8}>
          <Iconify icon="solar:danger-triangle-bold" width={48} color="error.main" />
          <Typography variant="h6" sx={{ mt: 2 }} color="error">
            Failed to load payees
          </Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
            Please try refreshing the page
          </Typography>
        </Box>
      </Card>
    );
  }

  if (payees.length === 0) {
    return (
      <Card sx={{ borderRadius: 2, boxShadow: 2 }}>
        <CardHeader title="Payees" />
        <Box display="flex" flexDirection="column" alignItems="center" py={8}>
          <Iconify icon="solar:users-group-rounded-bold" width={48} color="text.disabled" />
          <Typography variant="h6" sx={{ mt: 2 }} color="text.secondary">
            No payees found
          </Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
            This payroll run has no associated payees
          </Typography>
        </Box>
      </Card>
    );
  }

  return (
    <Card sx={{ borderRadius: 2, boxShadow: 2, overflow: 'hidden' }}>
      <TableContainer sx={{ position: 'relative', overflow: 'unset' }}>
        {!allPayeesPaid && (
          <TableSelectedAction
            dense={false}
            numSelected={selectedPayees.length}
            rowCount={unpaidPayees.length}
            onSelectAllRows={handleSelectAll}
            action={
              <Button
                variant="contained"
                size="small"
                onClick={handlePaySelectedClick}
                startIcon={<Iconify icon="solar:check-circle-bold" />}
              >
                Pay Selected
              </Button>
            }
          />
        )}
        <Table>
          <TableHeadCustom
            headCells={TABLE_HEAD}
            rowCount={unpaidPayees.length}
            numSelected={selectedPayees.length}
            onSelectAllRows={allPayeesPaid ? undefined : handleSelectAll}
          />
          <TableBody>
            {payees.map((payee, index) => {
              const isPaid = payee.paid || false;
              const netPayAmount = Number(payee.net_pay || 0);
              const name = payee.full_name || payee.company_name || 'Unknown';
              const isEven = index % 2 === 0;
              const isSelected = selectedPayees.includes(payee.id);

              return (
                <TableRow
                  key={payee.id}
                  sx={{
                    bgcolor: isEven ? 'transparent' : alpha('#919EAB', 0.02),
                    '&:hover': {
                      bgcolor: alpha('#919EAB', 0.08),
                      transform: 'translateY(-1px)',
                      transition: 'all 0.2s ease-in-out',
                    },
                  }}
                >
                  {!allPayeesPaid && (
                    <TableCell padding="checkbox">
                      <Checkbox
                        checked={isSelected}
                        onChange={() => handleSelectPayee(payee.id)}
                        onClick={(e) => e.stopPropagation()}
                        disabled={isPaid}
                      />
                    </TableCell>
                  )}
                  <TableCell>
                    <Box display="flex" alignItems="center" gap={2}>
                      <Avatar
                        sx={{
                          width: 44,
                          height: 44,
                          bgcolor: 'primary.main',
                          color: 'primary.contrastText',
                          fontWeight: 700,
                          fontSize: '0.875rem',
                        }}
                      >
                        {getInitials(name)}
                      </Avatar>
                      <Box>
                        <Typography variant="subtitle2" sx={{ fontWeight: 600, mb: 0.5 }}>
                          {name}
                        </Typography>
                        <Typography variant="caption" color="text.secondary">
                          {payee.fein || payee.ssn || 'No ID'}
                        </Typography>
                      </Box>
                    </Box>
                  </TableCell>
                  <TableCell>
                    <Label color="info">
                      {_.startCase(payee.third_party_type || payee.payee_type)}
                    </Label>
                  </TableCell>
                  <TableCell>
                    <Chip
                      label={isPaid ? 'Paid' : 'Pending'}
                      color={isPaid ? 'success' : 'warning'}
                      size="small"
                      variant={isPaid ? 'filled' : 'outlined'}
                      icon={
                        <Iconify
                          icon={isPaid ? 'eva:checkmark-fill' : 'solar:clock-circle-bold'}
                          width={16}
                        />
                      }
                      sx={{
                        fontWeight: 600,
                        minWidth: 80,
                        '& .MuiChip-icon': { fontSize: 16 },
                      }}
                    />
                  </TableCell>
                  <TableCell align="right">
                    <Typography
                      variant="h6"
                      sx={{
                        fontWeight: 700,
                        color: netPayAmount > 0 ? 'success.main' : 'text.secondary',
                      }}
                    >
                      ${netPayAmount.toLocaleString()}
                    </Typography>
                  </TableCell>
                  <TableCell align="center">
                    <Button
                      variant={isPaid ? 'outlined' : 'contained'}
                      size="medium"
                      onClick={() => !isPaid && onPayeeAction(payee)}
                      startIcon={
                        <Iconify
                          icon={isPaid ? 'eva:checkmark-fill' : 'solar:check-circle-bold'}
                          width={18}
                        />
                      }
                      sx={{
                        minWidth: 100,
                        fontWeight: 600,
                        borderRadius: 2,
                        ...(isPaid && {
                          color: 'success.main',
                          borderColor: 'success.main',
                          '&:hover': {
                            borderColor: 'success.dark',
                            bgcolor: alpha('#00AB55', 0.08),
                          },
                        }),
                      }}
                    >
                      {isPaid ? 'Paid' : 'Pay Now'}
                    </Button>
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </TableContainer>
    </Card>
  );
}
