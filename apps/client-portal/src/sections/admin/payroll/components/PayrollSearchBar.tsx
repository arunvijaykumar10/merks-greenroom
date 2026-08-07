import type { ChangeEvent } from 'react';

import { Box, Stack, TextField, IconButton, InputAdornment } from '@mui/material';

import { Iconify } from 'src/components/iconify';

interface PayrollSearchBarProps {
  readonly searchValue?: string;
  readonly onSearchChange?: (value: string) => void;
  readonly placeholder?: string;
}

export default function PayrollSearchBar({
  searchValue = '',
  onSearchChange,
  placeholder = 'Search by Name',
}: Readonly<PayrollSearchBarProps>) {
  const handleSearchChange = (event: ChangeEvent<HTMLInputElement>) => {
    onSearchChange?.(event.target.value);
  };

  const handleClearSearch = () => {
    onSearchChange?.('');
  };

  return (
    <Stack direction="row" spacing={2} alignItems="center" justifyContent="space-between">
      <Box
        sx={{
          gap: 2,
          width: 1,
          flexGrow: 1,
          display: 'flex',
          alignItems: 'center',
        }}
      >
        <TextField
          value={searchValue}
          onChange={handleSearchChange}
          sx={{ width: 400 }}
          placeholder={placeholder}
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
                    onClick={handleClearSearch}
                    sx={{ color: 'text.disabled' }}
                  >
                    <Iconify icon="eva:close-fill" />
                  </IconButton>
                </InputAdornment>
              ),
            },
          }}
        />
      </Box>
    </Stack>
  );
}
