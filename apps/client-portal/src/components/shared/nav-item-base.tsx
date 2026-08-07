import type { Theme } from '@mui/material/styles';

import type { NavItemProps } from '../nav-section/types';

export type StyledState = Pick<NavItemProps, 'open' | 'active' | 'disabled'> & {
  variant: 'rootItem' | 'subItem';
};

export const shouldForwardProp = (prop: string) =>
  !['open', 'active', 'disabled', 'variant', 'sx'].includes(prop);

export const getItemIconStyles = () => ({
  width: 'var(--nav-icon-size)',
  height: 'var(--nav-icon-size)',
});

export const getItemTitleStyles = (theme: Theme) => ({
  ...theme.typography.body2,
  fontWeight: theme.typography.fontWeightMedium,
});
