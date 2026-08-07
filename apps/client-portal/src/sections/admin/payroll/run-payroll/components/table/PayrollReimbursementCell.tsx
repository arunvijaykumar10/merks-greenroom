import type {
  PayrollReimbursement,
  PayrollReimbursementMutationParams,
} from 'src/pages/admin/payroll/types';

import { useState } from 'react';

import { Box, TableCell, Typography } from '@mui/material';

import { fCurrency } from 'src/utils/format-number';

import { PayrollReimbursementForm } from '../form/reimbursement';
import { PayrollCellBreakdownView } from '../PayrollCellBreakdownView';
import { PayrollAddPayAdjustmentButton } from '../PayrollAddPayAdjustmentButton';

interface PayrollReimbursementCellProps {
  row: {
    id: string | number;
    reimbursements: {
      total: number;
      breakdown?: PayrollReimbursement[];
    };
  };
  onEdit?: (formFields: PayrollReimbursementMutationParams & { id: number }) => Promise<boolean>;
  onDelete?: (params: { reimbursementId: number }) => Promise<void>;
  onBulkCreate?: (formFields: PayrollReimbursementMutationParams[]) => Promise<boolean>;
  classCode: string;
  isExpanded?: boolean;
}

export const PayrollReimbursementCell = ({
  row,
  onEdit,
  onDelete,
  onBulkCreate,
  classCode,
  isExpanded = false,
}: PayrollReimbursementCellProps) => {
  const [openForm, setOpenForm] = useState(false);
  const [editingItem, setEditingItem] = useState<PayrollReimbursement | null>(null);

  const handleEditItem = (item: PayrollReimbursement, index: number) => {
    setEditingItem(item);
    setOpenForm(true);
  };

  const handleDeleteItem = async (index: number) => {
    const item = row?.reimbursements?.breakdown?.[index];
    if (item && onDelete) {
      await onDelete({ reimbursementId: item.id });
    }
  };

  return (
    <TableCell align="center">
      <Box sx={{ minWidth: 300 }}>
        {row?.reimbursements?.breakdown?.length === 0 || !row?.reimbursements?.total ? (
          <PayrollAddPayAdjustmentButton label="Reimbursement" onClick={() => setOpenForm(true)} />
        ) : (
          <>
            <Typography variant="body2" fontWeight={500} textAlign="center">
              {fCurrency(row?.reimbursements?.total)}
            </Typography>
            {isExpanded && row?.reimbursements?.breakdown && (
              <PayrollCellBreakdownView
                items={row.reimbursements.breakdown}
                onEdit={handleEditItem}
                onDelete={handleDeleteItem}
                addButtonLabel="Add Reimbursement"
                addButtonAction={() => setOpenForm(true)}
              />
            )}
          </>
        )}
      </Box>

      <PayrollReimbursementForm
        open={openForm}
        onClose={() => {
          setOpenForm(false);
          setEditingItem(null);
        }}
        entityId={Number(row.id)}
        editingItem={editingItem}
        onEdit={onEdit}
        onBulkCreate={onBulkCreate}
        classCode={classCode}
      />
    </TableCell>
  );
};
