import { forwardRef } from 'react';
import { mergeClasses } from 'minimal-shared/utils';

import Box from '@mui/material/Box';
import { styled } from '@mui/material/styles';

import { CompanySwitcher } from 'src/sections/admin/switch-company/CompanySwitcher';

import { navSectionClasses } from '../styles';

import type { NavItemProps } from '../types';

// ----------------------------------------------------------------------

export const NavItemSwitcher = forwardRef<HTMLDivElement, NavItemProps>((props, ref) => {
  const { icon, className, slotProps } = props;

  return (
    <ItemRoot
      ref={ref}
      className={mergeClasses([navSectionClasses.item.root, className])}
      sx={slotProps?.sx}
    >
      {icon && (
        <ItemIcon className={navSectionClasses.item.icon} sx={slotProps?.icon}>
          {icon}
        </ItemIcon>
      )}

      <Box sx={{ flex: 1, minWidth: 0 }}>
        <CompanySwitcher />
      </Box>
    </ItemRoot>
  );
});

// ----------------------------------------------------------------------

const ItemRoot = styled('div')(() => ({
  display: 'flex',
  alignItems: 'center',
  width: '100%',
  paddingTop: 'var(--nav-item-pt)',
  paddingLeft: 'var(--nav-item-pl)',
  paddingRight: 'var(--nav-item-pr)',
  paddingBottom: 'var(--nav-item-pb)',
  minHeight: 'var(--nav-item-root-height)',
  gap: 'var(--nav-icon-margin)',
}));

const ItemIcon = styled('span')(() => ({
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  width: 'var(--nav-icon-size)',
  height: 'var(--nav-icon-size)',
  flexShrink: 0,
}));
