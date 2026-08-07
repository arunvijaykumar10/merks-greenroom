import type { NavItemDataProps } from '../nav-section/types';

// ----------------------------------------------------------------------

export interface NavItemBaseProps {
  path: string;
  icon?: React.ReactNode;
  info?: React.ReactNode;
  title: string;
  caption?: string;
  open?: boolean;
  active?: boolean;
  disabled?: boolean;
  depth?: number;
  hasChild?: boolean;
  externalLink?: boolean;
  enabledRootRedirect?: boolean;
}

export interface NavItemPropsConfig {
  isActive: boolean;
  open: boolean;
  depth?: number;
  render?: any;
  slotProps?: any;
  enabledRootRedirect?: boolean;
  navItemRef?: React.RefObject<HTMLButtonElement>;
  id?: string;
  handleOpenMenu?: (event?: React.MouseEvent<HTMLElement>) => void;
  onClose?: () => void;
}

/**
 * Creates standardized nav item props from data and config
 */
export function createNavItemBaseProps(
  data: NavItemDataProps,
  config: NavItemPropsConfig
): NavItemBaseProps {
  return {
    path: data.path,
    icon: data.icon,
    info: data.info,
    title: data.title,
    caption: data.caption,
    open: config.open,
    active: config.isActive,
    disabled: data.disabled,
    depth: config.depth,
    hasChild: !!data.children,
    externalLink: false, // Will be determined by nav-item component
    enabledRootRedirect: config.enabledRootRedirect,
  };
}

/**
 * Creates event handlers for nav items
 */
export function createNavItemHandlers(config: NavItemPropsConfig) {
  return {
    onClick: config.handleOpenMenu,
    onMouseEnter: config.handleOpenMenu,
    onMouseLeave: config.onClose,
  };
}

/**
 * Determines if nav item is a root item based on depth
 */
export function isRootItem(depth?: number): boolean {
  return (depth ?? 1) === 1;
}

/**
 * Gets appropriate slot props based on depth
 */
export function getSlotPropsForDepth(depth: number | undefined, slotProps: any) {
  return isRootItem(depth) ? slotProps?.rootItem : slotProps?.subItem;
}
