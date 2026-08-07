import type { UseSetStateReturn } from 'minimal-shared/hooks';
import type { UserTableFilters } from 'src/pages/users/types';

import _ from 'lodash';
import { useMemo, useCallback } from 'react';

import TextField from '@mui/material/TextField';
import InputAdornment from '@mui/material/InputAdornment';

import { Iconify } from 'src/components/iconify';
import {
  TableToolbarContainer,
  TableToolbarSearchBox,
} from 'src/components/table-toolbar/TableToolbarContainer';

// ----------------------------------------------------------------------
type Props = Readonly<{
  onResetPage: () => void;
  filters: UseSetStateReturn<UserTableFilters>;
}>;

export function UsersTableToolbar({ filters, onResetPage }: Props) {
  const { state: currentFilters, setState: updateFilters } = filters;

  const debouncedUpdateFilters = useMemo(
    () =>
      _.debounce((name: string) => {
        onResetPage();
        updateFilters({ name });
      }, 300),
    [onResetPage, updateFilters]
  );

  const handleFilterName = useCallback(
    (event: React.ChangeEvent<HTMLInputElement>) => {
      debouncedUpdateFilters(event.target.value);
    },
    [debouncedUpdateFilters]
  );

  return (
    <TableToolbarContainer>
      <TableToolbarSearchBox>
        <TextField
          sx={{ width: 400 }}
          value={currentFilters.name}
          onChange={handleFilterName}
          placeholder="Search by name or email..."
          slotProps={{
            input: {
              startAdornment: (
                <InputAdornment position="start">
                  <Iconify icon="eva:search-fill" sx={{ color: 'text.disabled' }} />
                </InputAdornment>
              ),
            },
          }}
        />
      </TableToolbarSearchBox>
    </TableToolbarContainer>
  );
}
