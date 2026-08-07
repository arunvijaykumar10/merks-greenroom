import { Box, Paper, Stack, Tooltip, IconButton, Typography } from '@mui/material';

import { Iconify } from 'src/components/iconify';

interface DownloadSectionProps {
  label: string;
  onClick: () => void;
  description?: string;
}

export const DownloadSection = ({ label, onClick, description }: DownloadSectionProps) => (
  <Paper
    variant="outlined"
    sx={{
      p: 2,
      borderRadius: 2,
      bgcolor: 'grey.50',
      borderStyle: 'dashed',
      '&:hover': {
        bgcolor: 'grey.100',
      },
    }}
  >
    <Stack direction="row" alignItems="center" justifyContent="space-between" spacing={2}>
      <Box>
        <Typography variant="subtitle2" fontWeight={600}>
          {label}
        </Typography>
        {description && (
          <Typography variant="body2" color="text.secondary">
            {description}
          </Typography>
        )}
      </Box>
      <Tooltip title="Download">
        <IconButton
          size="small"
          onClick={onClick}
          sx={{
            bgcolor: 'primary.main',
            color: 'white',
            '&:hover': {
              bgcolor: 'primary.dark',
            },
          }}
        >
          <Iconify icon="fa7-solid:download" width={18} height={18} />
        </IconButton>
      </Tooltip>
    </Stack>
  </Paper>
);
