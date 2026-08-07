import type { Company } from 'src/pages/common/companies/types';

import _ from 'lodash';

import { Box, Card, Typography } from '@mui/material';

import { Iconify } from 'src/components/iconify';

import { EXCLUDED_TAX_FIELDS } from 'src/sections/admin/dashboard/utils/taxParameters';

interface TaxParametersProps {
  company?: Company;
}

interface TaxItemProps {
  label: string;
  value: string;
}

const TaxItem = ({ label, value }: TaxItemProps) => (
  <Box sx={{ mb: 2 }}>
    <Typography variant="body2" color="text.secondary" sx={{ mb: 0.5 }}>
      {label}
    </Typography>
    <Typography variant="body1" sx={{ fontWeight: 500 }}>
      {value}
    </Typography>
  </Box>
);

export const TaxParameters = ({ company }: TaxParametersProps) => {
  const taxParams = company?.company_tax_parameters?.filter(
    (param) => !EXCLUDED_TAX_FIELDS.has(param.tax_param_details?.name)
  );

  if (!taxParams || taxParams.length === 0) {
    return (
      <Card elevation={1} sx={{ pl: 3, pt: 3, pb: 3 }}>
        <Box sx={{ display: 'flex', alignItems: 'center', mb: 3 }}>
          <Iconify icon="mdi:calculator" sx={{ mr: 1, color: 'success.main' }} />
          <Typography variant="h6" sx={{ fontWeight: 600, color: 'success.main' }}>
            Tax Parameters
          </Typography>
        </Box>
        <Typography color="text.secondary">No tax parameters configured</Typography>
      </Card>
    );
  }

  const getDisplayValue = (param: any) => {
    const valueObj = JSON.parse(param.tax_param_value);
    const value = valueObj.value;

    if (param.tax_param_details.options) {
      const option = _.find(param.tax_param_details.options, (opt: any) => opt.value === value);
      return option ? option.label : value;
    }

    return value;
  };

  return (
    <Card elevation={1} sx={{ pl: 3, pt: 3, pb: 3 }}>
      <Box sx={{ display: 'flex', alignItems: 'center', mb: 3 }}>
        <Iconify icon="mdi:calculator" sx={{ mr: 1, color: 'success.main' }} />
        <Typography variant="h6" sx={{ fontWeight: 600, color: 'success.main' }}>
          Tax Parameters
        </Typography>
      </Box>

      <Box
        sx={{
          display: 'grid',
          gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' },
          gap: 2,
          pr: 0,
        }}
      >
        {taxParams.map((param, index) => (
          <TaxItem
            key={param.tax_param_details.name}
            label={param.tax_param_details.label}
            value={getDisplayValue(param)}
          />
        ))}
      </Box>
    </Card>
  );
};
