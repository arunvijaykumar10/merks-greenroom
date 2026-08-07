import { Box, Chip, Stack, alpha, Button, Typography } from '@mui/material';

import { Iconify } from 'src/components/iconify';
import { ConfirmDialog } from 'src/components/custom-dialog';

interface SelectedPayee {
  id: number;
  full_name?: string;
  company_name?: string;
  payee_type: string;
  net_pay?: number;
  paid?: boolean;
}

interface SuperAdminPayrollDialogsProps {
  approveDialogOpen: boolean;
  onApproveDialogClose: () => void;
  onApprove: () => void;
  isApproving: boolean;
  confirmPaymentOpen: boolean;
  onConfirmPaymentClose: () => void;
  onConfirmPayment: () => void;
  isProcessingPayment: boolean;
  selectedPayee: SelectedPayee | null;
  confirmBulkPaymentOpen?: boolean;
  onConfirmBulkPaymentClose?: () => void;
  onConfirmBulkPayment?: () => void;
  selectedPayeesCount?: number;
}

export function SuperAdminPayrollDialogs({
  approveDialogOpen,
  onApproveDialogClose,
  onApprove,
  isApproving,
  confirmPaymentOpen,
  onConfirmPaymentClose,
  onConfirmPayment,
  isProcessingPayment,
  selectedPayee,
  confirmBulkPaymentOpen = false,
  onConfirmBulkPaymentClose = () => {},
  onConfirmBulkPayment = () => {},
  selectedPayeesCount = 0,
}: Readonly<SuperAdminPayrollDialogsProps>) {
  const payeeName = selectedPayee?.full_name || selectedPayee?.company_name || 'Unknown';
  const payeeAmount = Number(selectedPayee?.net_pay || 0);

  return (
    <>
      <ConfirmDialog
        open={approveDialogOpen}
        onClose={onApproveDialogClose}
        title="Approve Payroll Run"
        content={
          <Box>
            <Box
              sx={{
                p: 3,
                borderRadius: 2,
                bgcolor: alpha('#00AB55', 0.08),
                border: `1px solid ${alpha('#00AB55', 0.2)}`,
                mb: 3,
              }}
            >
              <Stack direction="row" spacing={2} alignItems="center">
                <Iconify icon="eva:checkmark-fill" width={24} color="success.main" />
                <Typography variant="subtitle1" sx={{ fontWeight: 600 }}>
                  Ready to Approve
                </Typography>
              </Stack>
              <Typography variant="body2" color="text.secondary" sx={{ mt: 1, ml: 4 }}>
                This action will mark the payroll as approved and enable payment processing.
              </Typography>
            </Box>
            <Typography variant="body1">
              Once approved, you&rsquo;ll be able to process individual payments to all payees in
              this payroll run. This action cannot be undone.
            </Typography>
          </Box>
        }
        action={
          <Button
            variant="contained"
            onClick={onApprove}
            disabled={isApproving}
            startIcon={
              isApproving ? (
                <Iconify icon="solar:restart-bold" width={18} />
              ) : (
                <Iconify icon="eva:checkmark-fill" width={18} />
              )
            }
            sx={{
              minWidth: 140,
              fontWeight: 600,
              borderRadius: 2,
            }}
          >
            {isApproving ? 'Approving...' : 'Approve Payroll'}
          </Button>
        }
      />

      <ConfirmDialog
        open={confirmPaymentOpen}
        onClose={onConfirmPaymentClose}
        title="Process Payment"
        content={
          <Box>
            {selectedPayee && (
              <Box
                sx={{
                  p: 3,
                  borderRadius: 2,
                  bgcolor: alpha('#2196F3', 0.08),
                  border: `1px solid ${alpha('#2196F3', 0.2)}`,
                  mb: 3,
                }}
              >
                <Stack spacing={2}>
                  <Stack direction="row" justifyContent="space-between" alignItems="center">
                    <Typography variant="subtitle1" sx={{ fontWeight: 600 }}>
                      {payeeName}
                    </Typography>
                    <Chip
                      label={selectedPayee.payee_type}
                      size="small"
                      color="primary"
                      variant="outlined"
                    />
                  </Stack>
                  <Stack direction="row" justifyContent="space-between" alignItems="center">
                    <Typography variant="body2" color="text.secondary">
                      Payment Amount:
                    </Typography>
                    <Typography variant="h6" sx={{ fontWeight: 700, color: 'success.main' }}>
                      ${payeeAmount.toLocaleString()}
                    </Typography>
                  </Stack>
                </Stack>
              </Box>
            )}
            <Typography variant="body1">
              Are you sure you want to process this payment? This action will mark the payment as
              completed and cannot be undone.
            </Typography>
          </Box>
        }
        action={
          <Button
            variant="contained"
            onClick={onConfirmPayment}
            disabled={isProcessingPayment}
            startIcon={
              isProcessingPayment ? (
                <Iconify icon="solar:restart-bold" width={18} />
              ) : (
                <Iconify icon="solar:check-circle-bold" width={18} />
              )
            }
            sx={{
              minWidth: 160,
              fontWeight: 600,
              borderRadius: 2,
            }}
          >
            {isProcessingPayment ? 'Processing...' : 'Process Payment'}
          </Button>
        }
      />

      <ConfirmDialog
        open={confirmBulkPaymentOpen}
        onClose={onConfirmBulkPaymentClose}
        title="Process Bulk Payment"
        content={
          <Box>
            <Box
              sx={{
                p: 3,
                borderRadius: 2,
                bgcolor: alpha('#FF9800', 0.08),
                border: `1px solid ${alpha('#FF9800', 0.2)}`,
                mb: 3,
              }}
            >
              <Stack direction="row" spacing={2} alignItems="center">
                <Iconify icon="solar:users-group-rounded-bold" width={24} color="warning.main" />
                <Typography variant="subtitle1" sx={{ fontWeight: 600 }}>
                  Bulk Payment Processing
                </Typography>
              </Stack>
              <Typography variant="body2" color="text.secondary" sx={{ mt: 1, ml: 4 }}>
                You are about to process payments for {selectedPayeesCount} payees.
              </Typography>
            </Box>
            <Typography variant="body1">
              Are you sure you want to process payments for all selected payees? This action will
              mark all payments as completed and cannot be undone.
            </Typography>
          </Box>
        }
        action={
          <Button
            variant="contained"
            color="warning"
            onClick={onConfirmBulkPayment}
            startIcon={<Iconify icon="solar:check-circle-bold" width={18} />}
            sx={{
              minWidth: 180,
              fontWeight: 600,
              borderRadius: 2,
            }}
          >
            Process {selectedPayeesCount} Payments
          </Button>
        }
      />
    </>
  );
}
