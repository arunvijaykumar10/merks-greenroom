import { Stack, Typography } from '@mui/material';

interface ViewFieldProps {
  label: string;
  value?: string | number | null;
}

export const ViewField = ({ label, value }: ViewFieldProps) => (
  <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1} sx={{ mb: 2, width: '100%' }}>
    <Typography
      variant="subtitle2"
      color="text.secondary"
      sx={{
        flex: { sm: '1 1 40%' },
        minWidth: 0,
        whiteSpace: 'pre-wrap',
        overflowWrap: 'anywhere',
        wordBreak: 'break-word',
      }}
    >
      {label}
    </Typography>

    <Typography
      variant="body1"
      sx={{
        flex: { sm: '1 1 60%' },
        minWidth: 0,
        whiteSpace: 'pre-wrap',
        overflowWrap: 'anywhere',
        wordBreak: 'break-word',
      }}
    >
      {value || 'Not provided'}
    </Typography>
  </Stack>
);
