import type { ChangeEvent } from 'react';

import { alpha } from '@mui/material/styles';
import { Box, Checkbox, TableRow, TableHead, TableCell, TableSortLabel } from '@mui/material';

interface SortConfig {
  key: string;
  direction: 'asc' | 'desc';
}

interface SortableColumn {
  key: string;
  label: string;
}

interface PayeeTableHeaderProps {
  sortConfig: SortConfig;
  onSort: (key: string) => void;
  selectedCount: number;
  totalCount: number;
  onSelectAll: (checked: boolean) => void;
}

const sortableColumns: SortableColumn[] = [
  { key: 'name', label: 'Name' },
  { key: 'union_status', label: 'Union Status' },
  { key: 'job_title', label: 'Job Title' },
  { key: 'department', label: 'Department' },
  { key: 'onboarded', label: 'Onboard Status' },
  { key: 'start_date', label: 'Start Date' },
  { key: 'paid_to_date', label: 'Paid To Date' },
];

export function PayeeTableHeader({
  sortConfig,
  onSort,
  selectedCount,
  totalCount,
  onSelectAll,
}: Readonly<PayeeTableHeaderProps>) {
  const renderSortableHeader = (column: SortableColumn) => (
    <Box
      sx={{ cursor: 'pointer', display: 'flex', alignItems: 'center', height: '100%' }}
      onClick={() => onSort(column.key)}
    >
      <TableSortLabel
        active={sortConfig.key === column.key}
        direction={sortConfig.key === column.key ? sortConfig.direction : 'desc'}
        sx={{ fontWeight: 'bold', flexGrow: 1 }}
      >
        {column.label}
      </TableSortLabel>
    </Box>
  );

  const handleSelectAll = (event: ChangeEvent<HTMLInputElement>) => {
    onSelectAll(event.target.checked);
  };

  return (
    <TableHead>
      <TableRow sx={{ bgcolor: (theme) => alpha(theme.palette.grey[500], 0.04) }}>
        <TableCell padding="checkbox">
          <Checkbox
            indeterminate={selectedCount > 0 && selectedCount < totalCount}
            checked={totalCount > 0 && selectedCount === totalCount}
            onChange={handleSelectAll}
          />
        </TableCell>
        {sortableColumns.map((column, index) => (
          <TableCell
            key={column.key}
            sx={{
              minWidth: {
                xs: index === 0 ? 200 : 120,
                sm: index === 0 ? 200 : 140,
                md: index === 0 ? 200 : 160,
              },
              display: {
                xs: index > 2 ? 'none' : 'table-cell',
                sm: index > 4 ? 'none' : 'table-cell',
                md: 'table-cell',
              },
            }}
          >
            {renderSortableHeader(column)}
          </TableCell>
        ))}
      </TableRow>
    </TableHead>
  );
}
