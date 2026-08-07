import type {
  PayrollThirdParty,
  PayrollReimbursementMutationParams,
} from 'src/pages/admin/payroll/types';

import _ from 'lodash';
import React from 'react';

import { Box, Collapse, TableCell, TextField, Typography, InputAdornment } from '@mui/material';

import {
  useUpdateThirdPartyReimbursementMutation,
  useDeleteThirdPartyReimbursementMutation,
  useBulkReimbursementsForThirdPartyMutation,
} from 'src/pages/admin/payroll/api';

import { AmountField } from 'src/components/form-fields';

import { PayrollCellBreakdownView } from '../../components/PayrollCellBreakdownView';
import { PayrollReimbursementCell as ReimbursementCell } from '../../components/table/PayrollReimbursementCell';
import {
  ExpandableNameCell,
  PayrollVendorRowSkeleton,
  PayrollBaseTableRow as BaseTableRow,
} from '../../components';

interface PayrollVendorsTableRowProps {
  row: PayrollThirdParty;
  selected: boolean;
  isExpanded: boolean;
  onSelectRow: () => void;
  onToggleExpand: (id: number) => void;
  onUpdateAmount: (vendorId: number, amount: number) => void;
  onUpdatePercentage: (vendorId: number, percentage: number) => void;
  classCode: string;
  isLoading: boolean;
  companyId: number;
  payrollRunId: number;
}

export const PayrollVendorsTableRow = ({
  row,
  selected,
  isExpanded,
  onSelectRow,
  onToggleExpand,
  onUpdateAmount,
  onUpdatePercentage,
  classCode,
  isLoading,
  companyId,
  payrollRunId,
}: PayrollVendorsTableRowProps) => {
  const [editThirdPartyReimbursement] = useUpdateThirdPartyReimbursementMutation();
  const [deleteThirdPartyReimbursement] = useDeleteThirdPartyReimbursementMutation();
  const [bulkReimbursementOperations] = useBulkReimbursementsForThirdPartyMutation();

  const typeLabel = _.startCase(row.type ?? '');
  const isReadOnlyType = _.includes(['agent', 'manager', 'child_trust'], row.type);

  const handleEditReimbursement = async (
    formFields: PayrollReimbursementMutationParams & { id: number }
  ) => {
    try {
      await editThirdPartyReimbursement({
        companyId,
        payrollRunId,
        lineItemId: row.id,
        reimbursementId: formFields.id,
        payrollReimbursement: {
          reimbursement_type: formFields.reimbursement_type || '',
          amount: String(formFields.amount || 0),
          ...(formFields.document && { document: formFields.document }),
          description: formFields.description || '',
          cost_code: formFields.cost_code || '',
          class_code: formFields.class_code,
        },
      }).unwrap();
      return true;
    } catch (error) {
      console.error('Failed to update reimbursement:', error);
      return false;
    }
  };

  const handleDeleteReimbursement = async (params: { reimbursementId: number }) => {
    try {
      await deleteThirdPartyReimbursement({
        companyId,
        payrollRunId,
        lineItemId: row.id,
        ...params,
      }).unwrap();
    } catch (error) {
      console.error('Failed to delete reimbursement:', error);
    }
  };

  const handleBulkCreateReimbursement = async (
    formFields: PayrollReimbursementMutationParams[]
  ) => {
    try {
      await bulkReimbursementOperations({
        companyId,
        payrollRunId,
        employeeId: row.id,
        operation: 'create',
        reimbursements: _.map(formFields, (field) => ({
          reimbursement_type: field.reimbursement_type || '',
          cost_code: field.cost_code || '',
          amount: String(field.amount || 0),
          ...(field.document && { document: field.document }),
          description: field.description || '',
        })),
      }).unwrap();
      return true;
    } catch (error) {
      console.error('Failed to create reimbursements:', error);
      return false;
    }
  };

  const handleBlur = (event: React.FocusEvent<HTMLInputElement>) => {
    const value = event.target.value;
    const numValue = _.toNumber(value);
    if (onUpdateAmount && !Number.isNaN(numValue) && numValue > 0) {
      onUpdateAmount(row.id, numValue);
    }
  };

  return (
    <BaseTableRow
      id={row.id}
      isSelected={selected}
      isExpanded={isExpanded}
      onSelectRow={() => onSelectRow()}
      onToggleExpand={onToggleExpand}
      disabled={isReadOnlyType}
      isLoading={isLoading}
      loadingComponent={<PayrollVendorRowSkeleton />}
    >
      <ExpandableNameCell name={row.name} subtitle={typeLabel} />
      <TableCell>
        <Box sx={{ width: 300 }}>
          {row.type === 'contractor' || row.type === 'vendor' ? (
            <AmountField
              name={`third_parties.${row.payroll_line_item_id}.total_pay`}
              onClick={(e) => e.stopPropagation()}
              onBlur={handleBlur}
              disabled={isReadOnlyType}
              sx={{ width: 250 }}
            />
          ) : (
            <TextField
              value={row.total_pay}
              disabled
              slotProps={{
                input: {
                  startAdornment: <InputAdornment position="start">$</InputAdornment>,
                },
              }}
            />
          )}

          {row?.represented_employees?.length > 0 && (
            <Collapse in={isExpanded} timeout={300}>
              <PayrollCellBreakdownView
                items={_.map(row.represented_employees, (represent) => ({
                  id: row.id,
                  name: represent.name,
                  amount: represent.commission_amount,
                }))}
              />
            </Collapse>
          )}
        </Box>
      </TableCell>
      {isReadOnlyType ? (
        <TableCell align="center">
          <Typography variant="body1" color="text.secondary">
            -
          </Typography>
        </TableCell>
      ) : (
        <ReimbursementCell
          row={{
            id: row.id,
            reimbursements: row?.reimbursements,
          }}
          isExpanded={isExpanded}
          onEdit={handleEditReimbursement}
          onDelete={handleDeleteReimbursement}
          onBulkCreate={handleBulkCreateReimbursement}
          classCode={classCode}
        />
      )}
    </BaseTableRow>
  );
};
