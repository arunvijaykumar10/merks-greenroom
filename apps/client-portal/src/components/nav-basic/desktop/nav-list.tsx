import { NavItem } from './nav-item';
import { navBasicClasses } from '../styles';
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
  enabledRootRedirect,
}: NavListProps) {
  const navLogic = useNavListLogic(data);
  const { isActive, open, onClose, anchorEl, navItemRef, isRtl, id, handleOpenMenu } = navLogic;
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
      dropdownClassName: navBasicClasses.dropdown.root,
      paperClassName: navBasicClasses.dropdown.paper,
      cssVars,
    },
    behavior: {
      depth: depth ?? 1,
      slotProps,
      handlers: { onMouseEnter: handleOpenMenu, onMouseLeave: onClose },
    },
  });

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
              enabledRootRedirect={enabledRootRedirect}
            />
          ),
        })}
    </NavLi>
  );
}

// ----------------------------------------------------------------------

const NavSubList = createNavSubList(NavList);
