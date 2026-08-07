import type { Company, AddressInfo } from 'src/pages/common/companies/types';

import { LoadingButton } from '@mui/lab';
import { Box, Card, Chip, Stack, Avatar, Typography } from '@mui/material';

import { getStatusColor } from 'src/utils/company-status';

import { Iconify } from 'src/components/iconify';

interface CompanyHeaderProps {
  company: Company;
  status: string;
  address?: AddressInfo;
  onStartReview?: () => void;
  isSubmitting: boolean;
}

export const CompanyHeader = ({
  company,
  status,
  address,
  onStartReview,
  isSubmitting,
}: CompanyHeaderProps) => {
  const { name, fein, company_type, phone } = company;
  const color = getStatusColor(status);
  const isSuspended = company.suspended ?? false;
  return (
    <Card sx={{ p: 3, bgcolor: `${color}.08`, border: `1px solid ${color}.24` }}>
      <Stack direction={{ xs: 'column', md: 'row' }} spacing={3} alignItems="center">
        <Avatar
          sx={{
            width: 56,
            height: 56,
          }}
        />

        <Box sx={{ flex: 1, minWidth: 0 }}>
          <Box
            sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 1 }}
          >
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
              <Typography variant="h4">{name}</Typography>
              <Chip
                label={isSuspended ? 'Inactive' : 'Active'}
                color={isSuspended ? 'error' : 'success'}
                size="small"
              />
            </Box>
            {status === 'submitted' && (
              <LoadingButton
                color="secondary"
                variant="contained"
                onClick={() => onStartReview?.()}
                startIcon={<Iconify icon="solar:notebook-bold-duotone" />}
                loading={isSubmitting}
              >
                Start Review
              </LoadingButton>
            )}
          </Box>

          {address && (
            <Box sx={{ mb: 2 }}>
              {address.address_line_1 && (
                <Typography variant="body2" color="text.secondary">
                  {address.address_line_1},
                </Typography>
              )}
              {address.address_line_2 && (
                <Typography variant="body2" color="text.secondary">
                  {address.address_line_2},
                </Typography>
              )}
              {(address.city || address.state || address.zip_code) && (
                <Typography variant="body2" color="text.secondary">
                  {[address.city, address.state].filter(Boolean).join(', ')}
                  {address.zip_code && ` - ${address.zip_code}`}.
                </Typography>
              )}
            </Box>
          )}

          <Stack
            direction="row"
            spacing={3}
            flexWrap="wrap"
            useFlexGap
            justifyContent="space-between"
          >
            <Box>
              <Typography variant="caption" color="success.main">
                FEIN
              </Typography>
              <Typography variant="body2" sx={{ fontWeight: 500 }}>
                {fein}
              </Typography>
            </Box>

            <Box>
              <Typography variant="caption" color="success.main">
                Type
              </Typography>
              <Typography variant="body2" sx={{ fontWeight: 500 }}>
                {company_type}
              </Typography>
            </Box>

            <Box>
              <Typography variant="caption" color="success.main">
                Phone
              </Typography>
              <Typography variant="body2" sx={{ fontWeight: 500 }}>
                {phone}
              </Typography>
            </Box>
          </Stack>
        </Box>
      </Stack>
    </Card>
  );
};
