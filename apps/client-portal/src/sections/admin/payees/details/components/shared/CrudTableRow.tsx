import type { ReactNode } from 'react';

import { Box, Stack, TableRow, TableCell, IconButton } from '@mui/material';

import { Iconify } from 'src/components/iconify';

interface CrudTableRowProps {
  isEditing?: boolean;
  isSubmitting?: boolean;
  onSave?: () => void;
  onCancelEdit?: () => void;
  onEdit?: () => void;
  onDelete?: () => void;
  isNewRow?: boolean;
  onCancelNewRow?: () => void;
  children: ReactNode;
}

const renderActionButtons = ({
  isNewRow = false,
  isEditing = false,
  isSubmitting = false,
  onCancelNewRow,
  onSave,
  onCancelEdit,
  onEdit,
  onDelete,
}: Pick<
  CrudTableRowProps,
  | 'isNewRow'
  | 'isEditing'
  | 'isSubmitting'
  | 'onCancelNewRow'
  | 'onSave'
  | 'onCancelEdit'
  | 'onEdit'
  | 'onDelete'
>) => {
  if (isNewRow && onCancelNewRow) {
    return (
      <Stack direction="row" justifyContent="flex-end">
        <IconButton
          size="small"
          onClick={onCancelNewRow}
          disabled={isSubmitting}
          sx={{ color: 'error.main' }}
        >
          <Iconify icon="mingcute:close-line" />
        </IconButton>
      </Stack>
    );
  }

  if (isEditing) {
    return (
      <Stack direction="row" spacing={0.5} justifyContent="flex-end">
        {onSave && (
          <IconButton
            size="small"
            onClick={onSave}
            disabled={isSubmitting}
            sx={{ color: 'success.main' }}
          >
            <Iconify icon="eva:checkmark-fill" />
          </IconButton>
        )}
        {onCancelEdit && (
          <IconButton
            size="small"
            onClick={onCancelEdit}
            disabled={isSubmitting}
            sx={{ color: 'error.main' }}
          >
            <Iconify icon="mingcute:close-line" />
          </IconButton>
        )}
      </Stack>
    );
  }

  return (
    <Stack direction="row" spacing={0.5} justifyContent="flex-end">
      {onEdit && (
        <IconButton
          size="small"
          onClick={onEdit}
          disabled={isSubmitting}
          sx={{ color: 'primary.main' }}
        >
          <Iconify icon="solar:pen-bold" />
        </IconButton>
      )}
      {onDelete && (
        <IconButton size="small" color="error" onClick={onDelete} disabled={isSubmitting}>
          <Iconify icon="solar:trash-bin-trash-bold" />
        </IconButton>
      )}
    </Stack>
  );
};

export const CrudTableRow = ({
  isEditing = false,
  isSubmitting = false,
  onSave,
  onCancelEdit,
  onEdit,
  onDelete,
  isNewRow = false,
  onCancelNewRow,
  children,
}: CrudTableRowProps) => (
  <TableRow
    sx={{
      '&:hover': { bgcolor: 'action.hover' },
      '&:last-child td': { borderBottom: 0 },
    }}
  >
    {children}
    <TableCell align="right">
      <Box display="flex" justifyContent="flex-end">
        {renderActionButtons({
          isNewRow,
          isEditing,
          isSubmitting,
          onCancelNewRow,
          onSave,
          onCancelEdit,
          onEdit,
          onDelete,
        })}
      </Box>
    </TableCell>
  </TableRow>
);
