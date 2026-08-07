import { Box, alpha, TableRow, TableCell, TableHead, TableSortLabel } from '@mui/material';

import { Iconify } from 'src/components/iconify';

interface SortConfig {
  key: string;
  direction: 'asc' | 'desc';
}

interface HeaderColumn {
  key: string;
  icon: string;
  label: string;
  sortable?: boolean;
}

interface SortableTableHeaderProps {
  columns: HeaderColumn[];
  onSort: (key: string) => void;
  sortConfig: SortConfig;
}

export function SortableTableHeader({
  columns,
  onSort,
  sortConfig,
}: Readonly<SortableTableHeaderProps>) {
  const createSortableHeader = (column: HeaderColumn) => {
    const isSortable = column.sortable ?? true;

    return (
      <TableCell
        key={column.key}
        sx={{
          fontWeight: 700,
          bgcolor: (theme) => alpha(theme.palette.primary.main, 0.08),
        }}
      >
        {isSortable ? (
          <TableSortLabel
            active={sortConfig.key === column.key}
            direction={sortConfig.key === column.key ? sortConfig.direction : 'asc'}
            onClick={() => onSort(column.key)}
          >
            <Box display="flex" alignItems="center" gap={1}>
              <Iconify icon={column.icon} width={16} />
              {column.label}
            </Box>
          </TableSortLabel>
        ) : (
          <Box display="flex" alignItems="center" gap={1}>
            <Iconify icon={column.icon} width={16} />
            {column.label}
          </Box>
        )}
      </TableCell>
    );
  };

  return (
    <TableHead>
      <TableRow>{columns.map((column) => createSortableHeader(column))}</TableRow>
    </TableHead>
  );
}
