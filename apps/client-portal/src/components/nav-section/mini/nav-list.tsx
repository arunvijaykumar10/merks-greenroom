import { NavItem } from './nav-item';
import { navSectionClasses } from '../styles';
import { useNavListLogic } from '../../shared/nav-list-base';
import { createNavItemProps } from '../../shared/nav-list-utils';
import { createNavSubList } from '../../shared/nav-sublist-factory';
import { NavLi, NavDropdown, NavDropdownPaper } from '../components';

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

  const renderNavItem = () => (
    <NavItem
      {...createNavItemProps(data, {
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
      })}
      badge={data.badge}
    />
  );

  const renderDropdown = () =>
    !!data.children && (
      <NavDropdown
        disableScrollLock
        aria-hidden={!open}
        id={id}
        open={open}
        anchorEl={anchorEl}
        anchorOrigin={{ vertical: 'center', horizontal: isRtl ? 'left' : 'right' }}
        transformOrigin={{ vertical: 'center', horizontal: isRtl ? 'right' : 'left' }}
        slotProps={{
          paper: {
            onMouseEnter: handleOpenMenu,
            onMouseLeave: onClose,
            className: navSectionClasses.dropdown.root,
          },
        }}
        sx={{ ...cssVars }}
      >
        <NavDropdownPaper
          className={navSectionClasses.dropdown.paper}
          sx={slotProps?.dropdown?.paper}
        >
          <NavSubList
            data={data.children}
            depth={depth}
            render={render}
            cssVars={cssVars}
            slotProps={slotProps}
            checkPermissions={checkPermissions}
            enabledRootRedirect={enabledRootRedirect}
          />
        </NavDropdownPaper>
      </NavDropdown>
    );

  if (data.allowedRoles && checkPermissions?.(data.allowedRoles)) {
    return null;
  }

  return (
    <NavLi disabled={data.disabled}>
      {renderNavItem()}
      {renderDropdown()}
    </NavLi>
  );
}

// ----------------------------------------------------------------------

const NavSubList = createNavSubList(NavList);
