import { Stack, TextField, Typography, InputAdornment } from '@mui/material';

import { Iconify } from 'src/components/iconify';

interface ReportSearchBarProps {
  searchTerm: string;
  onSearchChange: (value: string) => void;
  placeholder?: string;
  statusText?: string;
  children?: React.ReactNode;
}

export function ReportSearchBar({
  searchTerm,
  onSearchChange,
  placeholder = 'Search...',
  statusText,
  children,
}: Readonly<ReportSearchBarProps>) {
  return (
    <Stack direction="row" spacing={2} alignItems="center">
      <TextField
        placeholder={placeholder}
        value={searchTerm}
        onChange={(e) => onSearchChange(e.target.value)}
        slotProps={{
          input: {
            startAdornment: (
              <InputAdornment position="start">
                <Iconify icon="eva:search-fill" sx={{ color: 'text.disabled' }} />
              </InputAdornment>
            ),
          },
        }}
        sx={{ maxWidth: 400 }}
      />
      {children}
      {statusText && (
        <Typography variant="body2" color="text.secondary">
          {statusText}
        </Typography>
      )}
    </Stack>
  );
}
