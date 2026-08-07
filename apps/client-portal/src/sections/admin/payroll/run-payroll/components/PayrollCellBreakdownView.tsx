import _ from 'lodash';

import {
  Box,
  Table,
  Stack,
  Tooltip,
  TableRow,
  TableBody,
  TableCell,
  Typography,
  IconButton,
  TableContainer,
} from '@mui/material';

import { fCurrency } from 'src/utils/format-number';

import { Iconify } from 'src/components/iconify';

import { PayrollAddPayAdjustmentButton } from './PayrollAddPayAdjustmentButton';

type BreakdownViewItem = {
  id: number;
  name?: string;
  amount?: number | string;
  source?: 'custom' | 'default';
};

interface PayrollCellBreakdownViewProps<T extends BreakdownViewItem> {
  items: T[];
  onEdit?: (item: T, index: number) => void;
  onDelete?: (index: number) => void;
  isDeduction?: boolean;
  addButtonLabel?: string;
  addButtonAction?: () => void;
}

export const PayrollCellBreakdownView = <T extends BreakdownViewItem>({
  items,
  onEdit,
  onDelete,
  isDeduction,
  addButtonLabel,
  addButtonAction,
}: PayrollCellBreakdownViewProps<T>) => {
  const showEditDelete = (item: PayrollCellBreakdownViewProps<T>['items'][0]) =>
    isDeduction ? item.source === 'custom' : true;

  return (
    <Stack>
      <TableContainer>
        <Table size="small">
          <TableBody>
            {_.map(items, (item, index) => (
              <TableRow
                key={`${item.id}-${index}`}
                sx={{
                  '&:hover .actions': { opacity: 1 },
                  '& .MuiTableCell-root': { border: 0, py: 0.5 },
                }}
              >
                <TableCell>
                  <Tooltip title={item.name && item.name.length > 20 ? item.name : ''} arrow>
                    <Typography
                      variant="caption"
                      color="text.primary"
                      sx={{
                        fontSize: '0.8rem',
                        fontWeight: 500,
                        maxWidth: '140px',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                        whiteSpace: 'nowrap',
                        display: 'block',
                      }}
                    >
                      {item.name}
                    </Typography>
                  </Tooltip>
                </TableCell>

                <TableCell align="right">
                  <Stack direction="row" alignItems="center" justifyContent="flex-end" spacing={1}>
                    <Typography
                      variant="caption"
                      color="text.secondary"
                      sx={{ fontSize: '0.8rem', fontWeight: 450 }}
                    >
                      {fCurrency(item.amount)}
                    </Typography>
                    {onEdit && onDelete && showEditDelete(item) ? (
                      <Stack
                        direction="row"
                        spacing={0.5}
                        className="actions"
                        sx={{
                          opacity: 0,
                          transition: 'opacity 0.2s ease-in-out',
                          bgcolor: 'background.paper',
                          borderRadius: 0.5,
                          boxShadow: 1,
                          p: 0.25,
                        }}
                      >
                        <IconButton
                          size="small"
                          onClick={() => onEdit(item, index)}
                          sx={{ p: 0.5 }}
                        >
                          <Iconify icon="eva:edit-2-outline" width={18} />
                        </IconButton>
                        <IconButton
                          size="small"
                          sx={{ p: 0.5 }}
                          color="error"
                          onClick={() => onDelete(index)}
                        >
                          <Iconify icon="eva:trash-2-outline" width={18} />
                        </IconButton>
                      </Stack>
                    ) : (
                      <Box flex={1} />
                    )}
                  </Stack>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </TableContainer>
      {addButtonLabel && addButtonAction && (
        <PayrollAddPayAdjustmentButton label={addButtonLabel} onClick={addButtonAction} />
      )}
    </Stack>
  );
};
