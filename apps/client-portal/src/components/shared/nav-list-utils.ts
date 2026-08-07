import { isExternalLink } from 'minimal-shared/utils';

import type { NavItemDataProps } from '../nav-section/types';

// ----------------------------------------------------------------------

export interface NavItemRenderProps {
  ref?: React.Ref<HTMLButtonElement>;
  'aria-describedby'?: string;
  path: string;
  icon?: React.ReactNode;
  info?: React.ReactNode;
  title: string;
  caption?: string;
  active: boolean;
  open: boolean;
  disabled?: boolean;
  depth?: number;
  render?: any;
  hasChild: boolean;
  externalLink: boolean;
  enabledRootRedirect?: boolean;
  slotProps?: any;
  onMouseEnter?: () => void;
  onMouseLeave?: () => void;
  onClick?: () => void;
}

export function createNavItemProps(
  data: NavItemDataProps,
  options: {
    isActive: boolean;
    open: boolean;
    depth?: number;
    render?: any;
    slotProps?: any;
    enabledRootRedirect?: boolean;
    navItemRef?: React.Ref<HTMLButtonElement>;
    id?: string;
    handleOpenMenu?: () => void;
    onClose?: () => void;
    handleToggleMenu?: () => void;
  }
): NavItemRenderProps {
  const {
    isActive,
    open,
    depth,
    render,
    slotProps,
    enabledRootRedirect,
    navItemRef,
    id,
    handleOpenMenu,
    onClose,
    handleToggleMenu,
  } = options;

  return {
    ...(navItemRef && { ref: navItemRef }),
    ...(id && { 'aria-describedby': id }),
    path: data.path,
    icon: data.icon,
    info: data.info,
    title: data.title,
    caption: data.caption,
    active: isActive,
    open,
    disabled: data.disabled,
    depth,
    render,
    hasChild: !!data.children,
    externalLink: isExternalLink(data.path),
    enabledRootRedirect,
    slotProps: depth === 1 ? slotProps?.rootItem : slotProps?.subItem,
    ...(handleOpenMenu && { onMouseEnter: handleOpenMenu }),
    ...(onClose && { onMouseLeave: onClose }),
    ...(handleToggleMenu && { onClick: handleToggleMenu }),
  };
}
