import { BaseNavItem } from '../../shared/nav-item-base-component';

import type { NavItemProps } from '../types';

// ----------------------------------------------------------------------

export function NavItem(props: NavItemProps) {
  return <BaseNavItem {...props} variant="vertical" />;
}
