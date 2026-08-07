import { Box, Stack, TextField, IconButton, InputAdornment } from '@mui/material';

import { Iconify } from 'src/components/iconify';

import { SuperAdminPayrollTableToolbar } from './SuperAdminPayrollTableToolbar';

interface SuperAdminPayrollFiltersProps {
  searchValue: string;
  onSearchChange: (value: string) => void;
  tableData: Array<{
    company: { name?: string };
    payroll: { status?: string; frequency?: string };
  }>;
  onFilterChange: (filters: Record<string, string>) => void;
  onClearFilters: () => void;
}

export function SuperAdminPayrollFilters({
  searchValue,
  onSearchChange,
  tableData,
  onFilterChange,
  onClearFilters,
}: Readonly<SuperAdminPayrollFiltersProps>) {
  return (
    <Box
      sx={{
        p: 2.5,
        gap: 2,
        display: 'flex',
        pr: { xs: 2.5, md: 1 },
        flexDirection: { xs: 'column', md: 'row' },
        alignItems: { xs: 'flex-end', md: 'center' },
        borderBottom: 1,
        borderColor: 'divider',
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
          value={searchValue}
          onChange={(e) => onSearchChange(e.target.value)}
          placeholder="Search by company name, status, or frequency..."
          slotProps={{
            input: {
              startAdornment: (
                <InputAdornment position="start">
                  <Iconify icon="eva:search-fill" sx={{ color: 'text.disabled' }} />
                </InputAdornment>
              ),
              endAdornment: searchValue && (
                <InputAdornment position="end">
                  <IconButton
                    size="small"
                    onClick={() => onSearchChange('')}
                    sx={{ color: 'text.disabled' }}
                  >
                    <Iconify icon="mingcute:close-line" />
                  </IconButton>
                </InputAdornment>
              ),
            },
          }}
        />
        <SuperAdminPayrollTableToolbar
          tableData={tableData}
          onFilterChange={onFilterChange}
          onClearFilters={onClearFilters}
        />
      </Box>
      <Stack direction="row" spacing={1} />
    </Box>
  );
}
