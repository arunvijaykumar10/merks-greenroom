import { useBoolean } from 'minimal-shared/hooks';
import { useRef, useEffect, useCallback } from 'react';
import { isActiveLink, isExternalLink } from 'minimal-shared/utils';

import { usePathname } from 'src/routes/hooks';

import { NavItem } from './nav-item';
import { navSectionClasses } from '../styles';
import { NavLi, NavCollapse } from '../components';
import { NavItemSwitcher } from './nav-item-switcher';
import { createNavSubList } from '../../shared/nav-sublist-factory';

import type { NavListProps } from '../types';

// ----------------------------------------------------------------------

export function NavList({
  data,
  depth,
  render,
  slotProps,
  checkPermissions,
  enabledRootRedirect,
}: NavListProps) {
  const pathname = usePathname();
  const navItemRef = useRef<HTMLButtonElement>(null);

  const isActive = isActiveLink(pathname, data.path, data.deepMatch ?? !!data.children);

  const { value: open, onFalse: onClose, onToggle } = useBoolean(isActive);

  useEffect(() => {
    if (!isActive) onClose();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pathname]);

  const handleToggleMenu = useCallback(() => {
    if (data.children) onToggle();
  }, [data.children, onToggle]);

  const renderNavItem = () => {
    if (data.info === 'switcher') {
      return (
        <NavItemSwitcher
          title={data.title}
          path={data.path}
          icon={data.icon}
          slotProps={depth === 1 ? slotProps?.rootItem : slotProps?.subItem}
        />
      );
    }
    return (
      <NavItem
        ref={navItemRef}
        path={data.path}
        icon={data.icon}
        info={data.info}
        title={data.title}
        badge={data.badge}
        caption={data.caption}
        tooltip={data.tooltip}
        open={open}
        active={isActive}
        disabled={data.disabled}
        depth={depth}
        render={render}
        hasChild={!!data.children}
        externalLink={isExternalLink(data.path)}
        enabledRootRedirect={enabledRootRedirect}
        slotProps={depth === 1 ? slotProps?.rootItem : slotProps?.subItem}
        onClick={handleToggleMenu}
      />
    );
  };

  const renderCollapse = () =>
    !!data.children && (
      <NavCollapse mountOnEnter unmountOnExit depth={depth} in={open} data-group={data.title}>
        <NavSubList
          data={data.children}
          render={render}
          depth={depth}
          slotProps={slotProps}
          checkPermissions={checkPermissions}
          enabledRootRedirect={enabledRootRedirect}
        />
      </NavCollapse>
    );

  if (data.allowedRoles && checkPermissions?.(data.allowedRoles)) {
    return null;
  }

  return (
    <NavLi
      disabled={data.disabled}
      sx={{
        ...(!!data.children && {
          [`& .${navSectionClasses.li}`]: {
            '&:first-of-type': { mt: 'var(--nav-item-gap)' },
          },
        }),
      }}
    >
      {renderNavItem()}
      {renderCollapse()}
    </NavLi>
  );
}

// ----------------------------------------------------------------------

const NavSubList = createNavSubList(NavList, 'var(--nav-item-gap)');
