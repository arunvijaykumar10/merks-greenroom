import { NavItem } from './nav-item';
import { navSectionClasses } from '../styles';
import { createNavSubList } from '../../shared/nav-sublist-factory';
import { NavLi, NavDropdown, NavDropdownPaper } from '../components';
import { useNavListLogic, getDropdownOrigins } from '../../shared/nav-list-shared';
import { createNavItemHandlers, createNavItemBaseProps } from '../../shared/nav-item-props-factory';
import {
  createDropdownConfig,
  renderDropdown as renderDropdownFactory,
} from '../../shared/nav-dropdown-factory';

import type { NavListProps } from '../types';

// ----------------------------------------------------------------------

export function NavList({
  data,
  depth,
  render,
  cssVars,
  slotProps,
  checkPermissions,
  enabledRootRedirect,
}: NavListProps) {
  const { isActive, open, onClose, anchorEl, navItemRef, isRtl, id, handleOpenMenu } =
    useNavListLogic(data);
  const { anchorOrigin, transformOrigin } = getDropdownOrigins(depth ?? 1, isRtl);

  const navItemProps = createNavItemBaseProps(data, {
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
  });

  const handlers = createNavItemHandlers({ isActive, open, handleOpenMenu, onClose });

  const dropdownConfig = createDropdownConfig({
    id,
    open,
    anchorEl,
    positioning: { anchorOrigin, transformOrigin },
    styling: {
      dropdownClassName: navSectionClasses.dropdown.root,
      paperClassName: navSectionClasses.dropdown.paper,
      cssVars,
    },
    behavior: {
      depth: depth ?? 1,
      slotProps,
      handlers: { onMouseEnter: handleOpenMenu, onMouseLeave: onClose },
    },
  });

  if (data.allowedRoles && checkPermissions?.(data.allowedRoles)) {
    return null;
  }

  return (
    <NavLi disabled={data.disabled}>
      <NavItem ref={navItemRef} {...navItemProps} {...handlers} />
      {data.children &&
        renderDropdownFactory({
          data,
          config: dropdownConfig,
          NavDropdownComponent: NavDropdown,
          NavDropdownPaperComponent: NavDropdownPaper,
          children: (
            <NavSubList
              data={data.children}
              depth={depth}
              render={render}
              cssVars={cssVars}
              slotProps={slotProps}
              checkPermissions={checkPermissions}
              enabledRootRedirect={enabledRootRedirect}
            />
          ),
        })}
    </NavLi>
  );
}

// ----------------------------------------------------------------------

const NavSubList = createNavSubList(NavList);
