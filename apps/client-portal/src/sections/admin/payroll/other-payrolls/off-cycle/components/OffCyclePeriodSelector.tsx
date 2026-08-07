import type { OffCyclePeriodOption } from 'src/pages/admin/payroll/types';

import { Box, Stack, Typography } from '@mui/material';

import { fDate } from 'src/utils/format-time';

import { RHFAutocomplete } from 'src/components/hook-form';

interface OffCyclePeriodSelectorProps {
  availablePeriods: OffCyclePeriodOption[];
  payday?: string;
}

export const OffCyclePeriodSelector = ({
  availablePeriods,
  payday,
}: OffCyclePeriodSelectorProps) => (
  <Box
    sx={{
      backgroundColor: '#E8F5E8',
      p: 3,
      borderRadius: 2,
    }}
  >
    <Stack spacing={1}>
      <Typography variant="subtitle1" fontWeight="medium">
        Create Off-Cycle Payroll
      </Typography>
      <Typography variant="body2" color="text.secondary">
        Select a pay period to create an off-cycle payroll run outside the regular payroll schedule.
      </Typography>
      <Stack direction="row" spacing={2} alignItems="center" sx={{ mt: 2 }}>
        <RHFAutocomplete
          name="payPeriod"
          size="small"
          options={availablePeriods}
          getOptionLabel={(option) => option.label}
          isOptionEqualToValue={(option, value) => option.id === value.id}
          sx={{ width: 400 }}
          disableClearable
        />
        {payday && (
          <Typography variant="body2" color="text.secondary">
            Payday: {fDate(payday, 'ddd. MMM D, YYYY')}
          </Typography>
        )}
      </Stack>
    </Stack>
  </Box>
);
