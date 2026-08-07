import { Tab, Box, Tabs, alpha } from '@mui/material';

import { Label } from 'src/components/label';
import { Iconify } from 'src/components/iconify';

import type { TabValue } from '../types';

interface TabConfig {
  label: string;
  value: TabValue;
  icon: string;
  color: 'default' | 'warning' | 'info' | 'success' | 'primary' | 'secondary';
}

interface SuperAdminPayrollStatusTabsProps {
  activeTab: TabValue;
  onTabChange: (tab: TabValue) => void;
  counts: Record<TabValue, number>;
}

const tabs: TabConfig[] = [
  { label: 'All', value: 'all', icon: 'solar:list-bold', color: 'default' },
  { label: 'Pending', value: 'pending', icon: 'solar:clock-circle-bold', color: 'info' },
  { label: 'Approved', value: 'approved', icon: 'solar:check-circle-bold', color: 'primary' },
  {
    label: 'Partially Paid',
    value: 'partially_paid',
    icon: 'solar:pie-chart-bold',
    color: 'secondary',
  },
  { label: 'Completed', value: 'completed', icon: 'solar:check-circle-bold', color: 'success' },
];

export function SuperAdminPayrollStatusTabs({
  activeTab,
  onTabChange,
  counts,
}: Readonly<SuperAdminPayrollStatusTabsProps>) {
  return (
    <Box
      sx={{
        borderBottom: 1,
        borderColor: 'divider',
        bgcolor: (theme) => alpha(theme.palette.grey[50], 0.8),
      }}
    >
      <Tabs
        value={activeTab}
        onChange={(__, value) => onTabChange(value)}
        variant="scrollable"
        scrollButtons="auto"
        sx={{
          px: 1,
          '& .MuiTab-root': {
            textTransform: 'none',
            fontSize: '0.875rem',
          },
        }}
      >
        {tabs.map((tab) => (
          <Tab
            key={tab.value}
            iconPosition="end"
            value={tab.value}
            label={
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                <Iconify icon={tab.icon as any} width={18} />
                <Box component="span" sx={{ fontWeight: 500 }}>
                  {tab.label}
                </Box>
                <Label
                  variant={activeTab === tab.value ? 'filled' : 'soft'}
                  color={tab.color}
                  sx={{
                    minWidth: 24,
                    height: 20,
                    fontSize: '0.75rem',
                    fontWeight: 600,
                  }}
                >
                  {counts[tab.value]}
                </Label>
              </Box>
            }
            sx={{
              minHeight: 56,
              '&.Mui-selected': {
                color: 'primary.main',
                fontWeight: 600,
              },
            }}
          />
        ))}
      </Tabs>
    </Box>
  );
}
