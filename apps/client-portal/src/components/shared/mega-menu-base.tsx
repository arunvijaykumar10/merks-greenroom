import { useNavListLogic } from './nav-list-shared';
import { createNavItemProps } from './nav-list-utils';
import { NavLi, NavItem, NavDropdown, NavDropdownContent } from '../mega-menu/components';

import type { NavListProps } from '../mega-menu/types';

type MegaMenuVariant = 'vertical' | 'horizontal';

export function createMegaMenuNavList(variant: MegaMenuVariant, customSx?: any) {
  return function NavList({ data, render, slotProps, enabledRootRedirect }: NavListProps) {
    const { navItemRef, isActive, open, onClose, handleOpenMenu } = useNavListLogic(data as any);

    const isSingleList = data.children?.length === 1;
    const isMultiList = !isSingleList;

    return (
      <NavLi disabled={data.disabled} sx={customSx}>
        <NavItem
          ref={navItemRef}
          {...createNavItemProps(data as any, {
            isActive,
            open,
            render,
            slotProps,
            enabledRootRedirect,
            navItemRef,
            handleOpenMenu,
            onClose,
          })}
        />
        {!!data.children && (
          <NavDropdown
            variant={variant}
            open={open}
            isMultiList={isMultiList}
            onMouseEnter={handleOpenMenu}
            onMouseLeave={onClose}
            sx={slotProps?.dropdown}
          >
            <NavDropdownContent isMultiList={isMultiList} data={data} slotProps={slotProps} />
          </NavDropdown>
        )}
      </NavLi>
    );
  };
}
