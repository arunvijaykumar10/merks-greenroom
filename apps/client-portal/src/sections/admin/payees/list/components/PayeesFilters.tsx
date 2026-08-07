import type { Dayjs } from 'dayjs';
import type { UseSetStateReturn } from 'minimal-shared/hooks';

import { Box, Stack, TextField, InputAdornment } from '@mui/material';

import { Iconify } from 'src/components/iconify';

import { PayeesTableToolbar } from './PayeesTableToolbar';

interface TableFilters {
  name: string;
  payeeType: string;
  unionStatus: string[];
  onboarded: string[];
  startDateFrom: Dayjs | null;
  startDateTo: Dayjs | null;
  paidToDateFrom: Dayjs | null;
  paidToDateTo: Dayjs | null;
  queryParams?: Record<string, any>;
}

interface PayeesFiltersProps {
  filters: UseSetStateReturn<TableFilters>;
  tableData: any[];
  toolbarRef: React.RefObject<{ clearFilters: () => void } | null>;
  onSearchChange: (value: string) => void;
}

export function PayeesFilters({
  filters,
  tableData,
  toolbarRef,
  onSearchChange,
}: Readonly<PayeesFiltersProps>) {
  const { state: currentFilters } = filters;

  return (
    <Box
      sx={{
        p: 2.5,
        gap: 2,
        display: 'flex',
        pr: { xs: 2.5, md: 1 },
        flexDirection: { xs: 'column', md: 'row' },
        alignItems: { xs: 'flex-end', md: 'center' },
      }}
    >
      <Box
        sx={{
          gap: 2,
          width: 1,
          flexGrow: 1,
          display: 'flex',
          flexDirection: { xs: 'column', sm: 'row' },
          alignItems: 'center',
        }}
      >
        <TextField
          sx={{ width: { xs: '100%', sm: 400 } }}
          value={currentFilters.name}
          onChange={(e) => onSearchChange(e.target.value)}
          placeholder="Search by name, job title, or department..."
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
        <PayeesTableToolbar filters={filters} tableData={tableData} onClearFilter={toolbarRef} />
      </Box>
      <Stack direction="row" spacing={1} />
    </Box>
  );
}
