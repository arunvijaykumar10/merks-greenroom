import type { AvailablePayee } from 'src/pages/admin/payroll/types';

import _ from 'lodash';
import { useMemo } from 'react';

import {
  Box,
  Stack,
  Table,
  Button,
  Dialog,
  TableRow,
  Checkbox,
  TableBody,
  TableCell,
  IconButton,
  Typography,
  DialogTitle,
  DialogContent,
  TableContainer,
} from '@mui/material';

import { useSelector } from 'src/redux/store';
import { selectCurrentCompanyId } from 'src/redux/slice/selectors';
import {
  useGetAvailableEmployeesQuery,
  useBulkAddThirdPartiesMutation,
  useAddEmployeesToPayrollMutation,
  useGetAvailableThirdPartyPayeesQuery,
} from 'src/pages/admin/payroll/api';

import { Label } from 'src/components/label';
import { Iconify } from 'src/components/iconify';
import { useTable } from 'src/components/table/use-table';
import { TableNoData } from 'src/components/table/table-no-data';
import { TableSkeleton } from 'src/components/table/table-skeleton';
import { TableHeadCustom } from 'src/components/table/table-head-custom';
import { TableSelectedAction } from 'src/components/table/table-selected-action';
import { TablePaginationCustom } from 'src/components/table/table-pagination-custom';

interface PayrollAddPayeesDialogProps {
  open: boolean;
  onClose: () => void;
  payrollRunId: number;
  payeeType: 'employees' | 'third_parties';
}

export const PayrollAddPayeesDialog = ({
  open,
  onClose,
  payrollRunId,
  payeeType,
}: PayrollAddPayeesDialogProps) => {
  const table = useTable({ defaultRowsPerPage: 10 });
  const currentCompanyId = useSelector(selectCurrentCompanyId);

  const [addEmpsToPayroll, { isLoading: isAdding }] = useAddEmployeesToPayrollMutation();
  const [addThirdPartiesToPayroll, { isLoading: isAddingThirdParties }] =
    useBulkAddThirdPartiesMutation();

  const { data: availableEmployeessResponse, isLoading: isLoadingEmployees } =
    useGetAvailableEmployeesQuery(
      { companyId: currentCompanyId!, payrollId: payrollRunId },
      { skip: !currentCompanyId || !open || payeeType !== 'employees' }
    );

  const { data: availableThirdPartiesResponse, isLoading: isLoadingThirdParties } =
    useGetAvailableThirdPartyPayeesQuery(
      { companyId: currentCompanyId!, payrollId: payrollRunId },
      { skip: !currentCompanyId || !open || payeeType !== 'third_parties' }
    );

  const availablePayees = useMemo(() => {
    let payees: AvailablePayee[] = [];
    if (payeeType === 'employees') {
      payees = availableEmployeessResponse?.data?.available_payees || [];
    } else if (payeeType === 'third_parties') {
      payees = availableThirdPartiesResponse?.data?.available_payees || [];
    }
    return _.filter(payees, (payee) => payee.onboarded);
  }, [availableEmployeessResponse, availableThirdPartiesResponse, payeeType]);

  const isLoading = (() => {
    if (payeeType === 'employees') {
      return isLoadingEmployees;
    }
    return isLoadingThirdParties;
  })();

  const paginatedPayees = useMemo(() => {
    const startIndex = table.page * table.rowsPerPage;
    return _.slice(availablePayees, startIndex, startIndex + table.rowsPerPage);
  }, [availablePayees, table.page, table.rowsPerPage]);

  const handleSelectAll = (checked: boolean) => {
    table.onSelectAllRows(
      checked,
      _.map(availablePayees, (payee) => String(payee.id))
    );
  };

  const handleSelectPayee = (payeeId: number, checked: boolean) => {
    table.onSelectRow(String(payeeId));
  };

  const handleAddSelected = async () => {
    const userIds = _.map(table.selected, Number);

    if (payeeType === 'employees') {
      await addEmpsToPayroll({
        companyId: currentCompanyId!,
        payrollRunId,
        user_ids: userIds,
      });
    } else if (payeeType === 'third_parties') {
      await addThirdPartiesToPayroll({
        companyId: currentCompanyId!,
        payrollRunId,
        user_ids: userIds,
      });
    }

    table.setSelected([]);
    onClose();
  };

  const headCells = useMemo(() => {
    const cells = [
      { id: 'name', label: 'Name' },
      { id: 'email', label: 'Email' },
      { id: 'status', label: 'Status' },
    ];

    if (payeeType === 'employees') {
      cells.splice(1, 0, { id: 'job_title', label: 'Job Title' });
    }

    return cells;
  }, [payeeType]);

  return (
    <Dialog open={open} maxWidth="md" fullWidth>
      <DialogTitle>
        <Stack direction="row" alignItems="center" justifyContent="space-between">
          <Typography variant="h6">Add Payees to Payroll</Typography>
          <IconButton onClick={onClose} disabled={isAdding || isAddingThirdParties || isLoading}>
            <Iconify icon="mdi:close" />
          </IconButton>
        </Stack>
      </DialogTitle>
      <DialogContent>
        <Box>
          <Box sx={{ position: 'relative' }}>
            <TableSelectedAction
              numSelected={table.selected.length}
              rowCount={availablePayees.length}
              onSelectAllRows={handleSelectAll}
              action={
                <Box>
                  <Button
                    variant="contained"
                    size="small"
                    onClick={handleAddSelected}
                    disabled={isAdding || isAddingThirdParties || table.selected.length === 0}
                  >
                    {isAdding || isAddingThirdParties ? 'Adding...' : 'Add'}
                  </Button>
                </Box>
              }
            />
            <TableContainer sx={{ maxHeight: 440 }}>
              <Table>
                <TableHeadCustom
                  headCells={headCells}
                  rowCount={paginatedPayees.length}
                  numSelected={table.selected.length}
                  onSelectAllRows={handleSelectAll}
                />
                <TableBody>
                  {isLoading ? (
                    <TableSkeleton rowCount={table.rowsPerPage} cellCount={headCells.length + 1} />
                  ) : (
                    _.map(paginatedPayees, (payee: AvailablePayee) => (
                      <TableRow key={payee.id}>
                        <TableCell padding="checkbox">
                          <Checkbox
                            checked={_.includes(table.selected, String(payee.id))}
                            onChange={(e) => handleSelectPayee(payee.id, e.target.checked)}
                          />
                        </TableCell>
                        <TableCell>
                          <Stack>
                            <Typography variant="subtitle1">{payee.full_name}</Typography>
                            <Typography variant="body2" color="text.secondary">
                              {_.startCase(payee.payee_type)}
                            </Typography>
                          </Stack>
                        </TableCell>
                        {payeeType === 'employees' && (
                          <TableCell>{payee?.job_title || `${payee.full_name}`}</TableCell>
                        )}
                        <TableCell>{payee.email || `payee@${payee.id}.com`}</TableCell>
                        <TableCell>
                          <Label color={payee.onboarded ? 'success' : 'error'}>
                            {payee.onboarded ? 'Onboarded' : 'Not Onboarded'}
                          </Label>
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                  <TableNoData notFound={!isLoading && availablePayees.length === 0} />
                </TableBody>
              </Table>
            </TableContainer>
          </Box>
          <TablePaginationCustom
            count={availablePayees.length}
            page={table.page}
            rowsPerPage={table.rowsPerPage}
            onPageChange={table.onChangePage}
            onRowsPerPageChange={table.onChangeRowsPerPage}
            rowsPerPageOptions={[5, 10, 25, 50]}
          />
        </Box>
      </DialogContent>
    </Dialog>
  );
};
