import type { ReactNode } from 'react';

import { alpha } from '@mui/material/styles';
import { Stack, TableRow, Checkbox, TableCell, IconButton } from '@mui/material';

import { Iconify } from 'src/components/iconify';

interface PayrollBaseTableRowProps {
  id: number;
  isSelected: boolean;
  isExpanded?: boolean;
  isLoading?: boolean;
  onSelectRow: (id: number) => void;
  onToggleExpand?: (id: number) => void;
  children: ReactNode;
  disabled?: boolean;
  loadingComponent?: ReactNode;
}

export const PayrollBaseTableRow = ({
  id,
  isSelected,
  isExpanded = false,
  isLoading = false,
  onSelectRow,
  onToggleExpand,
  children,
  disabled = false,
  loadingComponent,
}: PayrollBaseTableRowProps) => {
  const handleRowClick = (e: React.MouseEvent) => {
    if (!onToggleExpand || isLoading) return;

    const target = e.target as HTMLElement;
    const isInteractiveElement = target.closest(
      'button, input, a, [role="button"], .MuiIconButton-root, .MuiButton-root, .MuiCheckbox-root, .MuiAutocomplete-root, .MuiDrawer-root, .MuiMenu-root, .MuiPopover-root, .MuiDialog-root, [role="menu"], [role="menuitem"], .MuiAutocomplete-popper, .MuiAutocomplete-option, [role="option"], [role="listbox"]'
    );

    if (!isInteractiveElement) {
      onToggleExpand(id);
    }
  };

  if (isLoading && loadingComponent) {
    return <>{loadingComponent}</>;
  }

  return (
    <TableRow
      onClick={handleRowClick}
      sx={{
        '&:hover': {
          bgcolor: (theme) => alpha(theme.palette.primary.main, 0.03),
        },
        cursor: onToggleExpand ? 'pointer' : 'default',
        ...(isExpanded && {
          '& .MuiTableCell-root': {
            verticalAlign: 'top',
            pt: 2,
          },
        }),
      }}
    >
      <TableCell padding="checkbox">
        <Stack direction="row" alignItems="center" spacing={1}>
          <Checkbox
            checked={isSelected}
            onChange={() => onSelectRow(id)}
            onClick={(e) => e.stopPropagation()}
            disabled={disabled}
          />
          {onToggleExpand && (
            <IconButton
              size="small"
              onClick={(e) => {
                e.stopPropagation();
                onToggleExpand(id);
              }}
            >
              <Iconify
                icon={isExpanded ? 'eva:arrow-ios-upward-fill' : 'eva:arrow-ios-downward-fill'}
              />
            </IconButton>
          )}
        </Stack>
      </TableCell>
      {children}
    </TableRow>
  );
};
