import { useBoolean } from 'minimal-shared/hooks';
import { useRef, useEffect, useCallback } from 'react';
import { isActiveLink, isExternalLink } from 'minimal-shared/utils';

import { usePathname } from 'src/routes/hooks';

import type { NavItemDataProps } from '../nav-section/types';

// ----------------------------------------------------------------------

export interface UseNavListLogicReturn {
  isActive: boolean;
  open: boolean;
  onClose: () => void;
  anchorEl: HTMLButtonElement | null;
  navItemRef: React.RefObject<HTMLButtonElement>;
  isRtl: boolean;
  id: string;
  handleOpenMenu: (event?: React.MouseEvent<HTMLElement>) => void;
}

/**
 * Shared navigation list logic for all nav variants
 */
export function useNavListLogic(data: NavItemDataProps): UseNavListLogicReturn {
  const pathname = usePathname();
  const navItemRef = useRef<HTMLButtonElement>(null);

  const isActive = isActiveLink(pathname, data.path, data.deepMatch ?? !!data.children);
  const { value: open, onFalse: onClose, onTrue: onOpen, onToggle } = useBoolean(isActive);

  const isRtl = false; // Can be extracted from theme if needed

  useEffect(() => {
    if (!isActive) onClose();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pathname]);

  const handleOpenMenu = useCallback(
    (event?: React.MouseEvent<HTMLElement>) => {
      if (data.children) {
        if (event?.type === 'mouseenter') {
          onOpen();
        } else {
          onToggle();
        }
      }
    },
    [data.children, onOpen, onToggle]
  );

  const id = data.title ? `nav-${data.title.toLowerCase().split(/\s+/).join('-')}` : '';

  return {
    isActive,
    open,
    onClose,
    anchorEl: navItemRef.current,
    navItemRef,
    isRtl,
    id,
    handleOpenMenu,
  };
}

/**
 * Get dropdown anchor origins based on depth and RTL
 */
export function getDropdownOrigins(depth: number, isRtl: boolean) {
  const isSubItem = depth > 1;

  let transformHorizontal: 'left' | 'right';
  if (isRtl) {
    transformHorizontal = 'left';
  } else if (isSubItem) {
    transformHorizontal = 'right';
  } else {
    transformHorizontal = 'left';
  }

  return {
    anchorOrigin: {
      vertical: isSubItem ? ('top' as const) : ('bottom' as const),
      horizontal: isRtl ? ('right' as const) : ('left' as const),
    },
    transformOrigin: {
      vertical: 'top' as const,
      horizontal: transformHorizontal,
    },
  };
}

/**
 * Check if user has permission to view nav item
 */
export function hasPermission(
  allowedRoles: string[] | undefined,
  checkPermissions?: (roles: string[]) => boolean
): boolean {
  if (!allowedRoles) return true;
  return !checkPermissions?.(allowedRoles);
}

/**
 * Determine if nav item should render external link
 */
export function shouldRenderExternalLink(path: string): boolean {
  return isExternalLink(path);
}
