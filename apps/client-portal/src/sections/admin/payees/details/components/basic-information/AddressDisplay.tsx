import type { AddressInfo } from 'src/pages/common/companies/types';

import { Box, Stack, Typography } from '@mui/material';

interface AddressDisplayProps {
  address?: AddressInfo;
  title?: string;
}

export const AddressDisplay = ({ address, title = 'Address Information' }: AddressDisplayProps) => (
  <Box>
    <Typography variant="subtitle1" sx={{ mb: 2, fontWeight: 600 }}>
      {title}
    </Typography>
    <Stack spacing={2}>
      <Box>
        <Typography variant="body2" color="text.secondary">
          Street Address
        </Typography>
        <Typography variant="body1">{address?.address_line_1 || '-'}</Typography>
        {address?.address_line_2 && (
          <Typography variant="body1">{address.address_line_2}</Typography>
        )}
      </Box>

      <Stack spacing={2} direction={{ xs: 'column', md: 'row' }}>
        <Box sx={{ flex: 1 }}>
          <Typography variant="body2" color="text.secondary">
            City
          </Typography>
          <Typography variant="body1">{address?.city || '-'}</Typography>
        </Box>
        <Box sx={{ flex: 1 }}>
          <Typography variant="body2" color="text.secondary">
            State
          </Typography>
          <Typography variant="body1">{address?.state || '-'}</Typography>
        </Box>
        <Box sx={{ flex: 1 }}>
          <Typography variant="body2" color="text.secondary">
            Zip Code
          </Typography>
          <Typography variant="body1">{address?.zip_code || '-'}</Typography>
        </Box>
      </Stack>
    </Stack>
  </Box>
);
