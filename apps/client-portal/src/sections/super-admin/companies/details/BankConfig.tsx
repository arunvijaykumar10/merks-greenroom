import type { Company } from 'src/pages/common/companies/types';

import _ from 'lodash';

import { Box, Card, Chip, Stack, Alert, CardHeader, Typography, CardContent } from '@mui/material';

import { fDate } from 'src/utils/format-time';

import { Iconify } from 'src/components/iconify';

import { useReviewDetails } from './useReviewDetails';

interface BankConfigCardProps {
  bankConfig?: Company['bank_config'];
  color?: string;
}

export const BankConfig = ({ bankConfig, color = 'primary' }: BankConfigCardProps) => {
  const { company } = useReviewDetails();

  const {
    bank_name = '',
    routing_number_ach = '',
    routing_number_wire = '',
    account_number = '',
    account_type = '',
  } = bankConfig || {};

  const { frequency, period, start_date } = company?.payroll_config || {};

  return (
    <Card
      elevation={1}
      sx={{
        height: '100%',
        background: `linear-gradient(135deg, ${color}.50 0%, transparent 100%)`,
      }}
    >
      <CardHeader
        avatar={<Iconify icon="mdi:bank" color={`${color}.main`} width={24} />}
        title={
          <Box display="flex" alignItems="center" gap={1} flexWrap="wrap">
            <Typography variant="h6" sx={{ fontWeight: 600, color: 'success.main' }}>
              Banking Details
            </Typography>
            {bankConfig && (
              <Chip
                label={bankConfig?.authorized ? 'Authorized' : 'Unauthorized'}
                color={bankConfig?.authorized ? 'success' : 'error'}
                size="small"
                icon={
                  <Iconify
                    icon={
                      bankConfig?.authorized ? 'solar:check-circle-bold' : 'solar:close-circle-bold'
                    }
                  />
                }
              />
            )}
          </Box>
        }
      />
      <CardContent>
        {!bankConfig && (
          <Alert
            severity="warning"
            sx={{
              mb: 2,
              bgcolor: `${color}.100`,
              border: 1,
              borderColor: `${color}.200`,
            }}
          >
            Bank Details not Configured
          </Alert>
        )}
        {bankConfig && (
          <Stack spacing={{ xs: 1.5, sm: 2 }}>
            {bank_name && (
              <Box>
                <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 600 }}>
                  Bank Name
                </Typography>
                <Typography variant="body1" sx={{ fontWeight: 500 }}>
                  {bank_name}
                </Typography>
              </Box>
            )}

            {routing_number_ach && (
              <Box>
                <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 600 }}>
                  ACH Routing
                </Typography>
                <Typography variant="body1" sx={{ fontWeight: 500, fontFamily: 'monospace' }}>
                  {routing_number_ach}
                </Typography>
              </Box>
            )}
            {routing_number_wire && (
              <Box>
                <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 600 }}>
                  Wire Routing
                </Typography>
                <Typography variant="body1" sx={{ fontWeight: 500, fontFamily: 'monospace' }}>
                  {routing_number_wire}
                </Typography>
              </Box>
            )}

            {account_number && (
              <Box>
                <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 600 }}>
                  Account Number
                </Typography>
                <Typography variant="body1" sx={{ fontWeight: 500, fontFamily: 'monospace' }}>
                  {account_number}
                </Typography>
              </Box>
            )}
            {account_type && (
              <Box>
                <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 600 }}>
                  Account Type
                </Typography>
                <Typography variant="body1" sx={{ fontWeight: 500 }}>
                  {_.startCase(account_type)}
                </Typography>
              </Box>
            )}
            <Box display="flex" alignItems="center" gap={1} flexWrap="wrap">
              <Iconify icon="solar:wad-of-money-bold" color={`${color}.main`} width={24} />
              <Typography variant="h6" sx={{ fontWeight: 600, color: 'success.main' }}>
                Payroll Set Up
              </Typography>
              {bankConfig && (
                <Chip
                  label={bankConfig?.authorized ? 'Authorized' : 'Unauthorized'}
                  color={bankConfig?.authorized ? 'success' : 'error'}
                  size="small"
                  icon={
                    <Iconify
                      icon={
                        bankConfig?.authorized
                          ? 'solar:check-circle-bold'
                          : 'solar:close-circle-bold'
                      }
                    />
                  }
                />
              )}
            </Box>

            {frequency && (
              <Box>
                <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 600 }}>
                  Pay Frequency
                </Typography>
                <Typography variant="body1" sx={{ fontWeight: 500 }}>
                  {frequency}
                </Typography>
              </Box>
            )}
            {period && (
              <Box>
                <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 600 }}>
                  Pay Period
                </Typography>
                <Typography variant="body1" sx={{ fontWeight: 500 }}>
                  {period}
                </Typography>
              </Box>
            )}
            {start_date && (
              <Box>
                <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 600 }}>
                  Project Start Date
                </Typography>
                <Typography variant="body1" sx={{ fontWeight: 500 }}>
                  {fDate(start_date, 'MM/DD/YYYY')}
                </Typography>
              </Box>
            )}
          </Stack>
        )}
      </CardContent>
    </Card>
  );
};
