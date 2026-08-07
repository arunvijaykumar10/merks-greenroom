import type { PayrollThirdParty } from 'src/pages/admin/payroll/types';

import _ from 'lodash';

import { Box, Tab, Tabs } from '@mui/material';

import { Label } from 'src/components/label';

type VendorTypeKey = 'all' | 'vendor' | 'contractor' | 'agent' | 'manager' | 'child_trust';

const VENDOR_TYPE_OPTIONS = [
  { label: 'All Third Parties', value: 'all' },
  { label: 'Vendors', value: 'vendor' },
  { label: 'Contractors', value: 'contractor' },
  { label: 'Agents', value: 'agent' },
  { label: 'Managers', value: 'manager' },
  { label: 'Child Trust', value: 'child_trust' },
];

type VendorsTableTabsProps = {
  vendorType: string;
  allVendors: PayrollThirdParty[];
  onFilterVendorType: (event: React.SyntheticEvent, newValue: string) => void;
  tabCounts?: {
    all: number;
    vendor: number;
    contractor: number;
    agent: number;
    manager: number;
    child_trust: number;
  };
};

export const VendorsTableTabs = ({
  vendorType,
  allVendors,
  onFilterVendorType,
  tabCounts,
}: VendorsTableTabsProps) => (
  <Box
    sx={{
      borderBottom: 1,
      borderColor: 'divider',
      bgcolor: 'background.paper',
    }}
  >
    <Tabs
      value={vendorType}
      onChange={onFilterVendorType}
      variant="scrollable"
      scrollButtons="auto"
      sx={[
        (theme) => ({
          px: { xs: 1, md: 2.5 },
          minHeight: 48,
          '& .MuiTabs-indicator': {
            height: 3,
            borderRadius: '3px 3px 0 0',
          },
          '& .MuiTab-root': {
            minHeight: 48,
            textTransform: 'none',
            fontWeight: 500,
            fontSize: '0.875rem',
            color: theme.vars.palette.text.secondary,
            '&.Mui-selected': {
              color: theme.vars.palette.primary.main,
              fontWeight: 600,
            },
            '&:hover': {
              color: theme.vars.palette.primary.main,
              opacity: 0.8,
            },
          },
        }),
      ]}
    >
      {_.map(VENDOR_TYPE_OPTIONS, (tab) => {
        const vendorCount =
          tab.value === 'all'
            ? allVendors.length
            : _.filter(allVendors, (r) => r?.type?.toLowerCase() === tab.value).length;
        const count = tabCounts ? tabCounts[tab.value as VendorTypeKey] : vendorCount;

        const isSelected = tab.value === vendorType;

        return (
          <Tab
            key={tab.value}
            iconPosition="end"
            value={tab.value}
            label={tab.label}
            icon={
              <Label
                variant={isSelected ? 'filled' : 'soft'}
                color={isSelected ? 'primary' : 'default'}
                sx={{
                  ml: 0.5,
                  minWidth: 20,
                  height: 20,
                  fontSize: '0.75rem',
                  fontWeight: 600,
                }}
              >
                {count}
              </Label>
            }
          />
        );
      })}
    </Tabs>
  </Box>
);
