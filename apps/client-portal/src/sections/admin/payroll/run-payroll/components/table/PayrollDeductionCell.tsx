import type {
  PayrollDeductions,
  PayrollDeductionsMutationParams,
} from 'src/pages/admin/payroll/types';

import { useState } from 'react';

import { Box, TableCell, Typography } from '@mui/material';

import { fCurrency } from 'src/utils/format-number';

import { PayrollDeductionForm } from '../form/deduction';
import { PayrollCellBreakdownView } from '../PayrollCellBreakdownView';
import { PayrollAddPayAdjustmentButton } from '../PayrollAddPayAdjustmentButton';

interface PayrollDeductionCellProps {
  row: {
    id: string | number;
    deductions: {
      total: number;
      breakdown?: PayrollDeductions[];
    };
  };
  onEdit?: (formFields: PayrollDeductionsMutationParams & { id: number }) => Promise<boolean>;
  onDelete?: (params: { deductionId: number }) => Promise<void>;
  onBulkCreate?: (formFields: PayrollDeductionsMutationParams[]) => Promise<boolean>;
  classCode: string;
  grossWages?: number;
  existingDeductionsTotal?: number;
  isExpanded?: boolean;
}

export const PayrollDeductionCell = ({
  row,
  onEdit,
  onDelete,
  onBulkCreate,
  classCode,
  grossWages,
  existingDeductionsTotal,
  isExpanded = false,
}: PayrollDeductionCellProps) => {
  const [openForm, setOpenForm] = useState(false);
  const [editingItem, setEditingItem] = useState<PayrollDeductions | null>(null);

  const handleEditItem = (item: PayrollDeductions, index: number) => {
    setEditingItem(item);
    setOpenForm(true);
  };

  const handleDeleteItem = async (index: number) => {
    const item = row?.deductions?.breakdown?.[index];
    if (item && onDelete) {
      await onDelete({ deductionId: item.id });
    }
  };

  return (
    <TableCell align="center">
      <Box sx={{ minWidth: 300 }}>
        {row?.deductions?.breakdown?.length === 0 || !row?.deductions?.total ? (
          <PayrollAddPayAdjustmentButton label="Deduction" onClick={() => setOpenForm(true)} />
        ) : (
          <>
            <Typography variant="body2" fontWeight={500} textAlign="center">
              {fCurrency(row?.deductions?.total)}
            </Typography>
            {isExpanded && row?.deductions?.breakdown && (
              <PayrollCellBreakdownView
                items={row.deductions.breakdown}
                onEdit={handleEditItem}
                onDelete={handleDeleteItem}
                isDeduction
                addButtonLabel="Add Deduction"
                addButtonAction={() => setOpenForm(true)}
              />
            )}
          </>
        )}
      </Box>

      <PayrollDeductionForm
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
        grossWages={grossWages}
        existingDeductionsTotal={existingDeductionsTotal}
      />
    </TableCell>
  );
};
