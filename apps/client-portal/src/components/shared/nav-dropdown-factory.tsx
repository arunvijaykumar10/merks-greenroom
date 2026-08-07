import type { ReactNode } from 'react';
import type { PopoverOrigin } from '@mui/material/Popover';

import type { NavItemDataProps } from '../nav-section/types';

// ----------------------------------------------------------------------

export interface DropdownConfig {
  id: string;
  open: boolean;
  anchorEl: HTMLElement | null;
  anchorOrigin: PopoverOrigin;
  transformOrigin: PopoverOrigin;
  onMouseEnter?: () => void;
  onMouseLeave?: () => void;
  dropdownClassName: string;
  paperClassName: string;
  cssVars?: Record<string, any>;
  depth: number;
  slotProps?: any;
}

export interface DropdownRenderProps {
  data: NavItemDataProps;
  config: DropdownConfig;
  children: ReactNode;
  NavDropdownComponent: any;
  NavDropdownPaperComponent: any;
}

export interface CreateDropdownConfigParams {
  id: string;
  open: boolean;
  anchorEl: HTMLElement | null;
  positioning: {
    anchorOrigin: PopoverOrigin;
    transformOrigin: PopoverOrigin;
  };
  styling: {
    dropdownClassName: string;
    paperClassName: string;
    cssVars?: Record<string, any>;
  };
  behavior: {
    depth: number;
    slotProps?: any;
    handlers?: { onMouseEnter?: () => void; onMouseLeave?: () => void };
  };
}

/**
 * Creates dropdown configuration for nav lists
 */
export function createDropdownConfig({
  id,
  open,
  anchorEl,
  positioning,
  styling,
  behavior,
}: CreateDropdownConfigParams): DropdownConfig {
  return {
    id,
    open,
    anchorEl,
    anchorOrigin: positioning.anchorOrigin,
    transformOrigin: positioning.transformOrigin,
    onMouseEnter: behavior.handlers?.onMouseEnter,
    onMouseLeave: behavior.handlers?.onMouseLeave,
    dropdownClassName: styling.dropdownClassName,
    paperClassName: styling.paperClassName,
    cssVars: styling.cssVars,
    depth: behavior.depth,
    slotProps: behavior.slotProps,
  };
}

/**
 * Renders dropdown with standardized props
 */
export function renderDropdown({
  data,
  config,
  children,
  NavDropdownComponent,
  NavDropdownPaperComponent,
}: DropdownRenderProps) {
  if (!data.children) return null;

  return (
    <NavDropdownComponent
      disableScrollLock
      aria-hidden={!config.open}
      id={config.id}
      open={config.open}
      anchorEl={config.anchorEl}
      anchorOrigin={config.anchorOrigin}
      transformOrigin={config.transformOrigin}
      slotProps={{
        paper: {
          onMouseEnter: config.onMouseEnter,
          onMouseLeave: config.onMouseLeave,
          className: config.dropdownClassName,
        },
      }}
      sx={getDropdownSx(config.cssVars, config.depth)}
    >
      <NavDropdownPaperComponent
        className={config.paperClassName}
        sx={config.slotProps?.dropdown?.paper}
      >
        {children}
      </NavDropdownPaperComponent>
    </NavDropdownComponent>
  );
}

/**
 * Gets dropdown styles based on depth
 */
function getDropdownSx(cssVars: Record<string, any> | undefined, depth: number) {
  return {
    ...cssVars,
    ...(depth > 1 && {
      ml: 0.5,
    }),
  };
}
