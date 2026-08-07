import type { ReactElement } from 'react';

import _ from 'lodash';

import { Box, Typography } from '@mui/material';

import { fCurrency } from 'src/utils/format-number';

interface TaxBreakdownItem {
  name: string;
  employee: number;
  employer: number;
}

interface LocalBreakdownItem {
  category?: string;
  amount?: string | number;
}

interface TaxBreakdownListProps {
  employeeTaxes: LocalBreakdownItem[];
  employerTaxes: LocalBreakdownItem[];
}

const isValidAmount = (amount: string | number | undefined): amount is string | number =>
  amount !== undefined && amount !== null && amount !== '';

const parseAmount = (amount: string | number): number => {
  const parsed: number = _.isString(amount) ? Number.parseFloat(amount) : amount;
  return _.isNaN(parsed) ? 0 : parsed;
};

export const TaxBreakdownList = ({
  employeeTaxes,
  employerTaxes,
}: TaxBreakdownListProps): ReactElement => {
  const taxMap = _.reduce(
    employeeTaxes,
    (map: Map<string, TaxBreakdownItem>, tax: LocalBreakdownItem) => {
      if (tax.category && isValidAmount(tax.amount)) {
        const key: string = _.toLower(tax.category);
        const amount: number = parseAmount(tax.amount);
        map.set(key, { name: tax.category, employee: amount, employer: 0 });
      }
      return map;
    },
    new Map<string, TaxBreakdownItem>()
  );

  _.reduce(
    employerTaxes,
    (map: Map<string, TaxBreakdownItem>, tax: LocalBreakdownItem) => {
      if (tax.category && isValidAmount(tax.amount)) {
        const key: string = _.toLower(tax.category);
        const amount: number = parseAmount(tax.amount);
        const existing: TaxBreakdownItem | undefined = map.get(key);
        if (existing) {
          existing.employer = amount;
        } else {
          map.set(key, { name: tax.category, employee: 0, employer: amount });
        }
      }
      return map;
    },
    taxMap
  );

  const taxItems: TaxBreakdownItem[] = Array.from(taxMap.values());

  return (
    <Box sx={{ bgcolor: 'grey.50' }}>
      <Box
        sx={{
          px: 3,
          py: 1.5,
          bgcolor: 'background.paper',
          borderBottom: '1px solid',
          borderColor: 'divider',
        }}
      >
        <Typography variant="body2" fontWeight={600}>
          Tax Breakdown
        </Typography>
      </Box>
      <Box sx={{ p: 2 }}>
        <Box
          sx={{
            display: 'grid',
            gridTemplateColumns: '2fr 1fr 1fr',
            gap: 2,
            mb: 2,
            px: 2,
            py: 1,
            bgcolor: 'primary.50',
            borderRadius: 1,
            border: '1px solid',
            borderColor: 'primary.200',
          }}
        >
          <Typography variant="body2" fontWeight={700}>
            Tax Type
          </Typography>
          <Typography variant="body2" fontWeight={700} textAlign="right">
            Employee
          </Typography>
          <Typography variant="body2" fontWeight={700} textAlign="right">
            Employer
          </Typography>
        </Box>
        {_.map(taxItems, (tax: TaxBreakdownItem, index: number) => (
          <Box
            key={index}
            sx={{
              display: 'grid',
              gridTemplateColumns: '2fr 1fr 1fr',
              gap: 2,
              py: 1.5,
              px: 2,
              mb: index < taxItems.length - 1 ? 1 : 0,
              bgcolor: 'background.paper',
              borderRadius: 1,
              border: '1px solid',
              borderColor: 'divider',
              transition: 'all 0.2s ease-in-out',
              '&:hover': {
                bgcolor: 'action.hover',
                transform: 'translateY(-1px)',
                boxShadow: 1,
              },
            }}
          >
            <Typography variant="body2" fontWeight={500}>
              {tax.name}
            </Typography>
            <Typography variant="body2" textAlign="right" fontWeight={600}>
              {tax.employee > 0 ? fCurrency(tax.employee) : 'N/A'}
            </Typography>
            <Typography variant="body2" textAlign="right" fontWeight={600}>
              {tax.employer > 0 ? fCurrency(tax.employer) : 'N/A'}
            </Typography>
          </Box>
        ))}
      </Box>
    </Box>
  );
};
