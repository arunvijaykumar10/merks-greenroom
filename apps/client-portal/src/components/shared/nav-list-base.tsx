import { useEffect, useCallback } from 'react';
import { isActiveLink } from 'minimal-shared/utils';
import { usePopoverHover } from 'minimal-shared/hooks';

import { useTheme } from '@mui/material/styles';
import { popoverClasses } from '@mui/material/Popover';

import { usePathname } from 'src/routes/hooks';

import type { NavListProps } from '../nav-section/types';

export function useNavListLogic(data: NavListProps['data']) {
  const theme = useTheme();
  const pathname = usePathname();
  const isActive = isActiveLink(pathname, data.path, data.deepMatch ?? !!data.children);

  const {
    open,
    onOpen,
    onClose,
    anchorEl,
    elementRef: navItemRef,
  } = usePopoverHover<HTMLButtonElement>();

  const isRtl = theme.direction === 'rtl';
  const id = open ? `${data.title}-popover` : undefined;

  useEffect(() => {
    if (open) onClose();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pathname]);

  const handleOpenMenu = useCallback(() => {
    if (data.children) onOpen();
  }, [data.children, onOpen]);

  return {
    theme,
    pathname,
    isActive,
    open,
    onOpen,
    onClose,
    anchorEl,
    navItemRef,
    isRtl,
    id,
    handleOpenMenu,
  };
}

export function getDropdownOrigins(depth: number, isRtl: boolean) {
  if (depth === 1) {
    return {
      anchorOrigin: { vertical: 'bottom', horizontal: isRtl ? 'right' : 'left' } as const,
      transformOrigin: { vertical: 'top', horizontal: isRtl ? 'right' : 'left' } as const,
    };
  }
  return {
    anchorOrigin: { vertical: 'center', horizontal: isRtl ? 'left' : 'right' } as const,
    transformOrigin: { vertical: 'center', horizontal: isRtl ? 'right' : 'left' } as const,
  };
}

export function getDropdownSx(cssVars: any, depth: number) {
  return {
    ...cssVars,
    [`& .${popoverClasses.paper}`]: {
      ...(depth === 1 && { pt: 1, ml: -0.75 }),
    },
  };
}
