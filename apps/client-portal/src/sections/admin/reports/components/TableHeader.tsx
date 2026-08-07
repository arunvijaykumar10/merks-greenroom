import { TableSortLabel } from '@mui/material';

interface TableHeaderProps {
  readonly orderBy: string;
  readonly order: 'asc' | 'desc';
  readonly onSort: (key: string) => void;
  readonly columnKey: string;
  readonly label: string;
}

export function SortableTableHeader({
  orderBy,
  order,
  onSort,
  columnKey,
  label,
}: Readonly<TableHeaderProps>) {
  return (
    <TableSortLabel
      active={orderBy === columnKey}
      direction={orderBy === columnKey ? order : 'asc'}
      onClick={() => onSort(columnKey)}
      sx={{ fontWeight: 'bold' }}
    >
      {label}
    </TableSortLabel>
  );
}
