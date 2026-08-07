import type { Dayjs } from 'dayjs';
import type { IDatePickerControl } from 'src/types/common';
import type { UseSetStateReturn } from 'minimal-shared/hooks';

import { useCallback } from 'react';

import TextField from '@mui/material/TextField';
import InputAdornment from '@mui/material/InputAdornment';
import { DatePicker } from '@mui/x-date-pickers/DatePicker';
import { formHelperTextClasses } from '@mui/material/FormHelperText';

import { Iconify } from 'src/components/iconify';
import {
  TableToolbarContainer,
  TableToolbarSearchBox,
} from 'src/components/table-toolbar/TableToolbarContainer';

// ----------------------------------------------------------------------
interface TableFilters {
  name: string;
  status: string;
  startDate: Dayjs | null;
  endDate: Dayjs | null;
}

type Props = Readonly<{
  dateError: boolean;
  onResetPage: () => void;
  filters: UseSetStateReturn<TableFilters>;
}>;

export function CompaniesTableToolbar({ filters, onResetPage, dateError }: Props) {
  const { state: currentFilters, setState: updateFilters } = filters;

  const handleFilterName = useCallback(
    (event: React.ChangeEvent<HTMLInputElement>) => {
      onResetPage();
      updateFilters({ ...currentFilters, name: event.target.value });
    },
    [onResetPage, updateFilters, currentFilters]
  );

  const handleFilterStartDate = useCallback(
    (newValue: IDatePickerControl) => {
      onResetPage();
      updateFilters({ ...currentFilters, startDate: newValue });
    },
    [onResetPage, updateFilters, currentFilters]
  );

  const handleFilterEndDate = useCallback(
    (newValue: IDatePickerControl) => {
      onResetPage();
      updateFilters({ ...currentFilters, endDate: newValue });
    },
    [onResetPage, updateFilters, currentFilters]
  );

  return (
    <TableToolbarContainer>
      <DatePicker
        label="Start date"
        value={currentFilters.startDate}
        onChange={handleFilterStartDate}
        slotProps={{ textField: { fullWidth: true } }}
        sx={{ maxWidth: { md: 200 } }}
      />

      <DatePicker
        label="End date"
        value={currentFilters.endDate}
        onChange={handleFilterEndDate}
        slotProps={{
          textField: {
            fullWidth: true,
            error: dateError,
            helperText: dateError ? 'End date must be later than start date' : null,
          },
        }}
        sx={{
          maxWidth: { md: 200 },
          [`& .${formHelperTextClasses.root}`]: {
            position: { md: 'absolute' },
            bottom: { md: -40 },
          },
        }}
      />

      <TableToolbarSearchBox>
        <TextField
          sx={{ width: 400 }}
          value={currentFilters.name}
          onChange={handleFilterName}
          placeholder="Search Company by name or Company Type..."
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
