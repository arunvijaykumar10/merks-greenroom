import { Box, Card, Alert, Grid2, CardHeader, Typography, CardContent } from '@mui/material';

import { Iconify } from 'src/components/iconify';

interface AddressInfoProps {
  address?: {
    id?: number;
    address_type?: string;
    address_line_1?: string;
    address_line_2?: string;
    city?: string;
    state?: string;
    zip_code?: string;
    country?: string;
    active_from: string;
    active_until: null | string;
  };
  color?: string;
}

export const AddressInfo = ({ address, color = 'primary' }: AddressInfoProps) => (
  <Card
    elevation={1}
    sx={{
      height: '100%',
      background: `linear-gradient(135deg, ${color}.50 0%, transparent 100%)`,
    }}
  >
    <CardHeader
      avatar={<Iconify icon="solar:flag-bold" color={`${color}.main`} width={24} />}
      title={
        <Box display="flex" alignItems="center" gap={1} flexWrap="wrap">
          <Typography variant="h6" sx={{ fontWeight: 600 }}>
            Address Information
          </Typography>
        </Box>
      }
    />
    <CardContent>
      {address ? (
        <Box sx={{ mb: 2 }}>
          <Box
            sx={{
              p: 2,
              bgcolor: `${color}.100`,
              mb: 2,
            }}
          >
            <Grid2 container spacing={2}>
              {address.address_line_1 && (
                <Grid2 size={{ xs: 12, sm: 6 }}>
                  <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 600 }}>
                    Address Line 1
                  </Typography>
                  <Typography variant="body1">{address.address_line_1}</Typography>
                </Grid2>
              )}
              {address.address_line_2 && (
                <Grid2 size={{ xs: 12, sm: 6 }}>
                  <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 600 }}>
                    Address Line 2
                  </Typography>
                  <Typography variant="body1">{address.address_line_2}</Typography>
                </Grid2>
              )}
              {address.city && (
                <Grid2 size={{ xs: 12, sm: 6 }}>
                  <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 600 }}>
                    City
                  </Typography>
                  <Typography variant="body1">{address.city}</Typography>
                </Grid2>
              )}
              {address.state && (
                <Grid2 size={{ xs: 12, sm: 6 }}>
                  <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 600 }}>
                    State
                  </Typography>
                  <Typography variant="body1">{address.state}</Typography>
                </Grid2>
              )}
              {address.zip_code && (
                <Grid2 size={{ xs: 12, sm: 6 }}>
                  <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 600 }}>
                    Zipcode
                  </Typography>
                  <Typography variant="body1">{address.zip_code}</Typography>
                </Grid2>
              )}
              {address.country && (
                <Grid2 size={{ xs: 12, sm: 6 }}>
                  <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 600 }}>
                    Country
                  </Typography>
                  <Typography variant="body1">{address.country}</Typography>
                </Grid2>
              )}
            </Grid2>
          </Box>
        </Box>
      ) : (
        <Alert
          severity="warning"
          sx={{
            mb: 2,
            bgcolor: `${color}.100`,
            border: 1,
            borderColor: `${color}.200`,
          }}
        >
          No Active Address Exists
        </Alert>
      )}
    </CardContent>
  </Card>
);
