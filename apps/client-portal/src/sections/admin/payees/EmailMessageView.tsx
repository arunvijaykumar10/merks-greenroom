import React from 'react';

import { Box, Chip, Stack, Button, TextField, Typography } from '@mui/material';

import { Iconify } from 'src/components/iconify';

const EmailMessageview = ({
  addDocuments,
  selectedReports,
}: {
  addDocuments: () => void;
  selectedReports: string[];
}) => (
  <Box p={3} borderRadius={2}>
    <Typography fontWeight={600} gutterBottom>
      Email Subject Field
    </Typography>
    <TextField placeholder="Type Your Email Subject" fullWidth variant="outlined" margin="dense" />

    <Typography fontWeight={600} mt={2} gutterBottom>
      Email Body Field
    </Typography>

    {selectedReports.length > 0 && (
      <Stack direction="row" spacing={1} flexWrap="wrap" mb={2}>
        {selectedReports.map((report) => (
          <Chip key={report} label={report} color="success" variant="outlined" size="small" />
        ))}
      </Stack>
    )}

    <Button
      startIcon={<Iconify icon="solar:add-circle-bold" />}
      variant="outlined"
      sx={{ mt: 1 }}
      onClick={addDocuments}
    >
      Add onboarding Document
    </Button>
  </Box>
);

export default EmailMessageview;
