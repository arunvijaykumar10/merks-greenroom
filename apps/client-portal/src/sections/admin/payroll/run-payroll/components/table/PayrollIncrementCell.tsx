import type {
  PayrollIncrements,
  PayrollIncrementsMutationParams,
} from 'src/pages/admin/payroll/types';

import _ from 'lodash';
import { useMemo, useState } from 'react';

import { Box, TableCell, Typography } from '@mui/material';

import { fCurrency } from 'src/utils/format-number';

import { useGetPayeeQuery } from 'src/pages/admin/payees/api';
import { useGetRoleQuery, useUpdateAccessRoleMutation } from 'src/pages/common/api';

import { useAllJobTitleIncrements } from 'src/sections/admin/payees/details/hooks/useJobTitleIncrements';

import { useAuthContext } from 'src/auth/hooks';

import { PayrollIncrementForm } from '../form/increment';
import { PayrollCellBreakdownView } from '../PayrollCellBreakdownView';
import { PayrollAddPayAdjustmentButton } from '../PayrollAddPayAdjustmentButton';

interface PayrollIncrementCellProps {
  row: {
    id: string | number;
    increments: {
      total: number;
      breakdown?: PayrollIncrements[];
    };
    payee_id?: number;
    union_association_id?: number;
  };
  onEdit?: (formFields: PayrollIncrementsMutationParams & { id: number }) => Promise<boolean>;
  onDelete?: (params: { incrementId: number }) => Promise<void>;
  onBulkCreate?: (formFields: PayrollIncrementsMutationParams[]) => Promise<boolean>;
  classCode: string;
  isExpanded?: boolean;
  totalHourlyRate?: number;
  earningCode?: string;
}

export const PayrollIncrementCell = ({
  row,
  onEdit,
  onDelete,
  onBulkCreate,
  classCode,
  isExpanded = false,
  totalHourlyRate,
  earningCode,
}: PayrollIncrementCellProps) => {
  const [openForm, setOpenForm] = useState(false);
  const [editingItem, setEditingItem] = useState<PayrollIncrements | null>(null);
  const { currentCompany } = useAuthContext();
  const [updateAccessRole] = useUpdateAccessRoleMutation();

  const { data: payeeData } = useGetPayeeQuery(
    {
      company_id: Number(currentCompany?.id) || 0,
      payee_id: row.payee_id || 0,
    },
    {
      skip: !currentCompany?.id || !row.payee_id,
    }
  );

  const payeeUnionConfig = useMemo(
    () =>
      payeeData?.data?.engagement?.union_config?.find(
        (config) => config.union_association_id === row.union_association_id
      ),
    [payeeData, row.union_association_id]
  );

  const jobTitleId = useMemo(
    () => payeeUnionConfig?.job_title_id || 0,
    [payeeUnionConfig?.job_title_id]
  );

  const companyUnionConfigId = useMemo(
    () =>
      currentCompany?.union_configs?.find(
        (config) => config.union_association_id === row.union_association_id
      ),
    [currentCompany, row.union_association_id]
  );

  const { data: jobTitleData } = useGetRoleQuery(
    { jobTitleId: Number(jobTitleId) || 0, companyUnionConfigId: companyUnionConfigId?.id || 0 },
    {
      skip: !jobTitleId,
    }
  );

  const incrementOptions = useAllJobTitleIncrements(jobTitleData, earningCode);

  const handleEditItem = (item: PayrollIncrements, index: number) => {
    setEditingItem(item);
    setOpenForm(true);
  };

  const handleAddIncrementClick = async () => {
    if (jobTitleId && totalHourlyRate) {
      try {
        await updateAccessRole({
          roleId: jobTitleId,
          company_union_config_id: companyUnionConfigId?.id,
          non_weekly_compensation_rules: {
            total_hourly_rate: totalHourlyRate,
            earning_code: earningCode,
          },
        }).unwrap();
      } catch (error) {
        console.error('Failed to update access role:', error);
      }
    }
    setOpenForm(true);
  };

  const handleDeleteItem = async (index: number) => {
    const item = row?.increments?.breakdown?.[index];
    if (item && onDelete) {
      await onDelete({ incrementId: item.id });
    }
  };

  return (
    <TableCell align="center">
      <Box sx={{ minWidth: 300 }}>
        {row?.increments?.breakdown?.length === 0 || !row?.increments?.total ? (
          <PayrollAddPayAdjustmentButton label="Increment" onClick={handleAddIncrementClick} />
        ) : (
          <>
            <Typography variant="body2" fontWeight={500} textAlign="center">
              {fCurrency(row?.increments?.total)}
            </Typography>
            {isExpanded && row?.increments?.breakdown && (
              <PayrollCellBreakdownView
                items={row.increments.breakdown}
                onEdit={handleEditItem}
                onDelete={handleDeleteItem}
                addButtonLabel="Add Increment"
                addButtonAction={handleAddIncrementClick}
              />
            )}
          </>
        )}
      </Box>

      <PayrollIncrementForm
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
        options={_.map(incrementOptions, (opt) => opt.label)}
        incrementData={incrementOptions}
      />
    </TableCell>
  );
};
