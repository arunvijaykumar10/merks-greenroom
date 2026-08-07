import { Box, Stack, Avatar, TableCell, Typography } from '@mui/material';

import { fToNow } from 'src/utils/format-time';

interface PayrollNameCellProps {
  row: {
    id: string | number;
    name: string;
    email?: string;
    avatar_url?: string;
    last_login?: string;
  };
}

export const PayrollNameCell = ({ row }: PayrollNameCellProps) => (
  <TableCell>
    <Stack direction="row" alignItems="center" spacing={2}>
      <Avatar
        alt={row.name}
        src={row.avatar_url}
        sx={{
          width: 40,
          height: 40,
          bgcolor: 'primary.lighter',
          color: 'primary.dark',
          fontWeight: 600,
        }}
      >
        {row.name?.charAt(0)?.toUpperCase()}
      </Avatar>
      <Box>
        <Typography variant="subtitle2" noWrap>
          {row.name}
        </Typography>
        {row.email && (
          <Typography variant="body2" color="text.secondary" noWrap>
            {row.email}
          </Typography>
        )}
        {row.last_login && (
          <Typography variant="caption" color="text.disabled">
            Last login: {fToNow(row.last_login)}
          </Typography>
        )}
      </Box>
    </Stack>
  </TableCell>
);
