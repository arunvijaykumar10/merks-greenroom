import type { Breakdown, PayeeLineItem } from 'src/pages/admin/reports/types';

import { map, size } from 'lodash';

import {
  Box,
  Card,
  Chip,
  Stack,
  Button,
  Dialog,
  Divider,
  Typography,
  DialogTitle,
  DialogActions,
  DialogContent,
} from '@mui/material';

import { fCurrency } from 'src/utils/format-number';

interface PayeeDetailsDialogProps {
  readonly payee: PayeeLineItem | null;
  readonly payeeDetails: any;
  readonly onClose: () => void;
  readonly getPayeeTypeColorFn: (type: string) => any;
  readonly variant?: 'basic' | 'enhanced';
}

export function PayeeDetailsDialog({
  payee,
  payeeDetails,
  onClose,
  getPayeeTypeColorFn,
  variant = 'basic',
}: Readonly<PayeeDetailsDialogProps>) {
  if (!payeeDetails) return null;

  return (
    <Dialog
      open={!!payee}
      onClose={onClose}
      maxWidth={variant === 'enhanced' ? 'lg' : 'md'}
      fullWidth
    >
      <DialogTitle>
        <Stack direction="row" alignItems="center" spacing={2}>
          <Typography variant="h6">
            {payeeDetails?.first_name} {payeeDetails?.last_name}
          </Typography>
          <Chip
            label={payeeDetails?.payee_type}
            color={getPayeeTypeColorFn(payeeDetails?.payee_type || '')}
            size="small"
          />
        </Stack>
      </DialogTitle>
      <DialogContent>
        {variant === 'basic' ? (
          <BasicPayeeDetails payeeDetails={payeeDetails} />
        ) : (
          <EnhancedPayeeDetails payeeDetails={payeeDetails} />
        )}
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose}>Close</Button>
      </DialogActions>
    </Dialog>
  );
}

function BasicPayeeDetails({ payeeDetails }: { readonly payeeDetails: any }) {
  return (
    <Stack spacing={3}>
      <Stack direction={{ xs: 'column', md: 'row' }} spacing={2}>
        <Card variant="outlined" sx={{ p: 2, flex: 1 }}>
          <Typography variant="subtitle2" gutterBottom>
            Basic Information
          </Typography>
          <Stack spacing={1}>
            <Typography variant="body2">SSN: {payeeDetails?.tax_id || '-'}</Typography>
            <Typography variant="body2">Department: {payeeDetails?.department || '-'}</Typography>
            <Typography variant="body2">
              Job Title: {payeeDetails?.job_title?.name || '-'}
            </Typography>
          </Stack>
        </Card>
        <Card variant="outlined" sx={{ p: 2, flex: 1 }}>
          <Typography variant="subtitle2" gutterBottom>
            Pay Summary
          </Typography>
          <Stack spacing={1}>
            <Box display="flex" justifyContent="space-between">
              <Typography variant="body2">Gross Salary:</Typography>
              <Typography variant="body2" color="primary.main">
                {fCurrency(payeeDetails?.gross_salary || 0)}
              </Typography>
            </Box>
            <Box display="flex" justifyContent="space-between">
              <Typography variant="body2">Deductions:</Typography>
              <Typography variant="body2" color="error.main">
                -{fCurrency(payeeDetails?.deductions?.total || 0)}
              </Typography>
            </Box>
            <Box display="flex" justifyContent="space-between">
              <Typography variant="body2">Additions:</Typography>
              <Typography variant="body2" color="success.main">
                +{fCurrency(payeeDetails?.additions?.total || 0)}
              </Typography>
            </Box>
            <Divider />
            <Box display="flex" justifyContent="space-between">
              <Typography variant="subtitle2">Net Pay:</Typography>
              <Typography variant="subtitle2" color="primary.main">
                {fCurrency(payeeDetails?.net_pay || 0)}
              </Typography>
            </Box>
          </Stack>
        </Card>
      </Stack>
      {size(payeeDetails?.salary_adjustments?.breakdowns) > 0 && (
        <Card variant="outlined" sx={{ p: 2 }}>
          <Typography variant="subtitle2" gutterBottom>
            Salary Adjustments
          </Typography>
          <Stack spacing={1}>
            {map(payeeDetails?.salary_adjustments?.breakdowns || [], (adj: Breakdown) => (
              <Box key={adj.category} display="flex" justifyContent="space-between">
                <Typography variant="body2">{adj.category}</Typography>
                <Typography variant="body2">{adj.amount}</Typography>
              </Box>
            ))}
          </Stack>
        </Card>
      )}
      <Stack direction={{ xs: 'column', md: 'row' }} spacing={2}>
        {size(payeeDetails?.deductions?.breakdowns) > 0 && (
          <Card variant="outlined" sx={{ p: 2, flex: 1 }}>
            <Typography variant="subtitle2" gutterBottom>
              Deduction Details
            </Typography>
            <Stack spacing={1}>
              {map(payeeDetails?.deductions?.breakdowns || [], (ded: Breakdown) => (
                <Box key={ded.category} display="flex" justifyContent="space-between">
                  <Typography variant="body2">{ded.category}</Typography>
                  <Typography variant="body2" color="error.main">
                    {ded.amount}
                  </Typography>
                </Box>
              ))}
            </Stack>
          </Card>
        )}
        {size(payeeDetails?.additions?.breakdowns) > 0 && (
          <Card variant="outlined" sx={{ p: 2, flex: 1 }}>
            <Typography variant="subtitle2" gutterBottom>
              Addition Details
            </Typography>
            <Stack spacing={1}>
              {map(payeeDetails?.additions?.breakdowns || [], (add: Breakdown) => (
                <Box key={add.category} display="flex" justifyContent="space-between">
                  <Typography variant="body2">{add.category}</Typography>
                  <Typography variant="body2" color="success.main">
                    {add.amount}
                  </Typography>
                </Box>
              ))}
            </Stack>
          </Card>
        )}
      </Stack>
    </Stack>
  );
}

function EnhancedPayeeDetails({ payeeDetails }: { readonly payeeDetails: any }) {
  return (
    <Stack spacing={3}>
      <Card variant="outlined" sx={{ p: 3 }}>
        <Typography variant="h6" sx={{ mb: 2 }}>
          Payee Information
        </Typography>
        <Stack direction={{ xs: 'column', md: 'row' }} spacing={4}>
          <Stack spacing={1} flex={1}>
            <Typography variant="body2">
              <strong>Name:</strong> {payeeDetails?.first_name} {payeeDetails?.last_name}
            </Typography>
            <Typography variant="body2">
              <strong>SSN:</strong> {payeeDetails?.tax_id || '-'}
            </Typography>
            <Typography variant="body2">
              <strong>Type:</strong> {payeeDetails?.payee_type}
            </Typography>
            <Typography variant="body2">
              <strong>Union:</strong> {payeeDetails?.union || '-'}
            </Typography>
          </Stack>
          <Stack spacing={1} flex={1}>
            <Typography variant="body2">
              <strong>Job Title:</strong> {payeeDetails?.job_title?.name || '-'}
            </Typography>
            <Typography variant="body2">
              <strong>Department:</strong> {payeeDetails?.department || '-'}
            </Typography>
            <Typography variant="body2">
              <strong>Work State:</strong> {payeeDetails?.work_state || '-'}
            </Typography>
            <Typography variant="body2">
              <strong>Residential State:</strong> {payeeDetails?.residential_state || '-'}
            </Typography>
          </Stack>
        </Stack>
      </Card>

      {size(payeeDetails?.deductions?.breakdowns) > 0 && (
        <Card variant="outlined" sx={{ p: 3 }}>
          <Typography variant="h6" sx={{ mb: 2 }}>
            Employee Deductions
          </Typography>
          <Stack direction="row" flexWrap="wrap" gap={2}>
            {map(payeeDetails?.deductions?.breakdowns || [], (deduction: Breakdown) => (
              <Box
                key={deduction.category}
                display="flex"
                justifyContent="space-between"
                minWidth={200}
              >
                <Typography variant="body2">{deduction.category}:</Typography>
                <Typography variant="body2" color="error.main">
                  {fCurrency(deduction.amount)}
                </Typography>
              </Box>
            ))}
          </Stack>
        </Card>
      )}

      {size(payeeDetails?.employer_fringe?.breakdowns) > 0 && (
        <Card variant="outlined" sx={{ p: 3 }}>
          <Typography variant="h6" sx={{ mb: 2 }}>
            Employer Fringe Benefits
          </Typography>
          <Stack direction="row" flexWrap="wrap" gap={2}>
            {map(payeeDetails?.employer_fringe?.breakdowns || [], (fringe: Breakdown) => (
              <Box
                key={fringe.category}
                display="flex"
                justifyContent="space-between"
                minWidth={200}
              >
                <Typography variant="body2">{fringe.category}:</Typography>
                <Typography variant="body2" color="success.main">
                  {fCurrency(fringe.amount)}
                </Typography>
              </Box>
            ))}
          </Stack>
        </Card>
      )}

      <Card variant="outlined" sx={{ p: 3 }}>
        <Typography variant="h6" sx={{ mb: 2 }}>
          Pay Summary
        </Typography>
        <Stack spacing={1}>
          <Box display="flex" justifyContent="space-between">
            <Typography variant="body2">Wages:</Typography>
            <Typography variant="body2" color="primary.main">
              {fCurrency(payeeDetails?.gross_salary || 0)}
            </Typography>
          </Box>
          <Box display="flex" justifyContent="space-between">
            <Typography variant="body2">Reimbursements:</Typography>
            <Typography variant="body2" color="success.main">
              {fCurrency(payeeDetails?.reimbursements?.total || 0)}
            </Typography>
          </Box>
          <Box display="flex" justifyContent="space-between">
            <Typography variant="body2">Allowances:</Typography>
            <Typography variant="body2" color="success.main">
              {fCurrency(payeeDetails?.additions?.total || 0)}
            </Typography>
          </Box>
          <Divider />
          <Box display="flex" justifyContent="space-between">
            <Typography variant="subtitle2">Net Pay:</Typography>
            <Typography variant="subtitle2" color="primary.main" fontWeight={600}>
              {fCurrency(payeeDetails?.net_pay || 0)}
            </Typography>
          </Box>
        </Stack>
      </Card>
    </Stack>
  );
}
