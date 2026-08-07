import _ from 'lodash';

import { Box, Stack, Typography, IconButton } from '@mui/material';

import { fCurrency } from 'src/utils/format-number';

import { Iconify } from 'src/components/iconify';

interface PayrollFormAddedItemListProps<T> {
  items: T[];
  onDelete: (index: number) => void;
  getItemName: (item: T) => string;
  getItemAmount: (item: T) => number;
  getItemKey: (item: T, index: number) => string;
  amountColor?: 'primary.main' | 'error.main';
  amountPrefix?: string;
}

export const PayrollFormAddedItemList = <T,>({
  items,
  onDelete,
  getItemName,
  getItemAmount,
  getItemKey,
  amountColor = 'primary.main',
  amountPrefix = '',
}: PayrollFormAddedItemListProps<T>) => (
  <Stack spacing={1}>
    {_.map(items, (item, index) => (
      <Stack
        key={getItemKey(item, index)}
        direction="row"
        justifyContent="space-between"
        alignItems="center"
      >
        <Box>
          <Typography variant="body2">{getItemName(item)}</Typography>
        </Box>
        <Stack direction="row" alignItems="center" spacing={1}>
          <Typography variant="body2" fontWeight="medium" color={amountColor}>
            {amountPrefix}
            {fCurrency(getItemAmount(item))}
          </Typography>
          <IconButton onClick={() => onDelete(index)} sx={{ color: 'error.main' }}>
            <Iconify icon="eva:trash-2-outline" width={20} height={20} />
          </IconButton>
        </Stack>
      </Stack>
    ))}
  </Stack>
);
