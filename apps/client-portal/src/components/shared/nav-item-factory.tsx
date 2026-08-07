import { mergeClasses } from 'minimal-shared/utils';

import type { StyledState } from './nav-item-base';
import type { NavItemProps } from '../nav-section/types';

// ----------------------------------------------------------------------

export function createNavItemComponent(
  data: Pick<
    NavItemProps,
    | 'path'
    | 'icon'
    | 'info'
    | 'depth'
    | 'render'
    | 'hasChild'
    | 'externalLink'
    | 'enabledRootRedirect'
  >,
  createNavItem: (data: any) => any
) {
  return createNavItem({
    path: data.path,
    icon: data.icon,
    info: data.info,
    depth: data.depth ?? 1,
    render: data.render,
    hasChild: data.hasChild,
    externalLink: data.externalLink,
    enabledRootRedirect: data.enabledRootRedirect,
  });
}

export function createOwnerState(
  open?: boolean,
  active?: boolean,
  disabled?: boolean,
  isRootItem?: boolean
): StyledState {
  return {
    open,
    active,
    disabled,
    variant: isRootItem ? 'rootItem' : 'subItem',
  };
}

export function createItemRootClasses(
  baseClass: string,
  stateClasses: { open: string; active: string; disabled: string },
  className?: string,
  open?: boolean,
  active?: boolean,
  disabled?: boolean
) {
  return mergeClasses([baseClass, className], {
    [stateClasses.open]: open,
    [stateClasses.active]: active,
    [stateClasses.disabled]: disabled,
  });
}
