import { useBoolean } from 'minimal-shared/hooks';
import { isActiveLink } from 'minimal-shared/utils';
import { useRef, useEffect, useCallback } from 'react';

import { usePathname } from 'src/routes/hooks';

import { NavItem } from './nav-item';
import { navBasicClasses } from '../styles';
import { NavLi, NavCollapse } from '../components';
import { createNavItemProps } from '../../shared/nav-list-utils';
import { createNavSubList } from '../../shared/nav-sublist-factory';

import type { NavListProps } from '../types';

// ----------------------------------------------------------------------

export function NavList({ data, depth, render, slotProps, enabledRootRedirect }: NavListProps) {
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
        handleToggleMenu,
      })}
    />
  );

  const renderCollapse = () =>
    !!data.children && (
      <NavCollapse mountOnEnter unmountOnExit depth={depth} in={open} data-group={data.title}>
        <NavSubList
          data={data.children}
          depth={depth}
          render={render}
          slotProps={slotProps}
          enabledRootRedirect={enabledRootRedirect}
        />
      </NavCollapse>
    );

  return (
    <NavLi
      disabled={data.disabled}
      sx={{
        ...(!!data.children && {
          [`& .${navBasicClasses.li}`]: {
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
