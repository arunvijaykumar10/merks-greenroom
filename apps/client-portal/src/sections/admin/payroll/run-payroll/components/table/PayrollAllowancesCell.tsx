import type {
  PayrollAllowance,
  PayrollAllowanceMutationParams,
} from 'src/pages/admin/payroll/types';

import _ from 'lodash';
import { useState } from 'react';

import { Box, TableCell, Typography } from '@mui/material';

import { fCurrency } from 'src/utils/format-number';

import { ALLOWANCES_CATEGORY_OPTIONS } from 'src/sections/admin/payees/details';

import { PayrollAllowancesForm } from '../form/allowance';
import { PayrollCellBreakdownView } from '../PayrollCellBreakdownView';
import { PayrollAddPayAdjustmentButton } from '../PayrollAddPayAdjustmentButton';

interface PayrollAllowancesCellProps {
  row: {
    id: string | number;
    allowances: {
      total: number;
      breakdown?: PayrollAllowance[];
    };
  };
  onEdit?: (formFields: PayrollAllowanceMutationParams & { id: number }) => Promise<boolean>;
  onDelete?: (params: { allowanceId: number }) => Promise<void>;
  onBulkCreate?: (formFields: PayrollAllowanceMutationParams[]) => Promise<boolean>;
  classCode: string;
  isExpanded?: boolean;
}

export const PayrollAllowancesCell = ({
  row,
  onEdit,
  onDelete,
  onBulkCreate,
  classCode,
  isExpanded = false,
}: PayrollAllowancesCellProps) => {
  const [openForm, setOpenForm] = useState(false);
  const [editingItem, setEditingItem] = useState<PayrollAllowance | null>(null);

  const handleEditItem = (item: PayrollAllowance, index: number) => {
    setEditingItem(item);
    setOpenForm(true);
  };

  const handleDeleteItem = async (index: number) => {
    const item = row?.allowances?.breakdown?.[index];
    if (item && onDelete) {
      await onDelete({ allowanceId: item.id });
    }
  };

  return (
    <TableCell align="center">
      <Box sx={{ minWidth: 300 }}>
        {row?.allowances?.breakdown?.length === 0 || !row?.allowances?.total ? (
          <PayrollAddPayAdjustmentButton label="Allowance" onClick={() => setOpenForm(true)} />
        ) : (
          <>
            <Typography variant="body2" fontWeight={500} textAlign="center">
              {fCurrency(row?.allowances?.total)}
            </Typography>
            {isExpanded && row?.allowances?.breakdown && (
              <PayrollCellBreakdownView
                items={row.allowances.breakdown}
                onEdit={handleEditItem}
                onDelete={handleDeleteItem}
                addButtonLabel="Add Allowance"
                addButtonAction={() => setOpenForm(true)}
              />
            )}
          </>
        )}
      </Box>

      <PayrollAllowancesForm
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
        options={_.map(ALLOWANCES_CATEGORY_OPTIONS, (option) => option.value)}
      />
    </TableCell>
  );
};
