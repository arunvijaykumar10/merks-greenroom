import { useBoolean } from 'minimal-shared/hooks';
import { isActiveLink } from 'minimal-shared/utils';
import { useRef, useEffect, useCallback } from 'react';

import Divider from '@mui/material/Divider';
import Drawer, { drawerClasses } from '@mui/material/Drawer';

import { usePathname } from 'src/routes/hooks';

import { Scrollbar } from '../../scrollbar';
import { createNavItemProps } from '../../shared/nav-list-utils';
import { Nav, NavUl, NavLi, NavItem, NavSubList, NavDrawerHeader } from '../components';

import type { NavListProps } from '../types';

// ----------------------------------------------------------------------

export type NavListDrawerProps = NavListProps & {
  onCloseDrawerRoot: () => void;
};

export function NavListDrawer({
  data,
  render,
  cssVars,
  slotProps,
  onCloseDrawerRoot,
}: NavListDrawerProps) {
  const pathname = usePathname();
  const navItemRef = useRef<HTMLButtonElement>(null);
  const isActive = isActiveLink(pathname, data.path, data.deepMatch ?? !!data.children);
  const { value: open, onFalse: onClose, onTrue: onOpen } = useBoolean();

  useEffect(() => {
    if (open) onClose();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pathname]);

  useEffect(() => {
    if (!!data.children && isActive) onOpen();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleOpenSubDrawer = useCallback(() => {
    if (data.children) onOpen();
  }, [data.children, onOpen]);

  const handleCloseSubDrawer = useCallback(() => {
    onClose();
    onCloseDrawerRoot();
  }, [onClose, onCloseDrawerRoot]);

  return (
    <NavLi disabled={data.disabled}>
      <NavItem
        ref={navItemRef}
        {...createNavItemProps(data as any, {
          isActive,
          open,
          render,
          slotProps,
          navItemRef,
          handleToggleMenu: handleOpenSubDrawer,
        })}
      />
      {!!data.children && (
        <Drawer
          open={open}
          onClose={handleCloseSubDrawer}
          slotProps={{ backdrop: { invisible: true } }}
          sx={{
            ...cssVars,
            [`& .${drawerClasses.paper}`]: {
              display: 'flex',
              flexDirection: 'column',
              width: 'calc(var(--nav-width) - 8px)',
            },
          }}
        >
          <NavDrawerHeader title={data.title} onBack={onClose} />
          <Divider />
          <Scrollbar fillContent sx={{ p: 2 }}>
            <Nav>
              <NavUl sx={{ gap: 3 }}>
                <NavSubList data={data.children} slotProps={slotProps} />
              </NavUl>
            </Nav>
          </Scrollbar>
        </Drawer>
      )}
    </NavLi>
  );
}
