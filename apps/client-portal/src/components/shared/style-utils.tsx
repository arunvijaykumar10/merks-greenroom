import type { Theme } from '@mui/material/styles';

// ----------------------------------------------------------------------

/**
 * Creates flex layout styles
 */
export interface FlexOptions {
  direction?: 'row' | 'column';
  align?: 'flex-start' | 'center' | 'flex-end' | 'stretch';
  justify?: 'flex-start' | 'center' | 'flex-end' | 'space-between' | 'space-around';
  wrap?: 'nowrap' | 'wrap' | 'wrap-reverse';
  gap?: number;
}

export function createFlexStyles(options: FlexOptions = {}) {
  const { direction = 'row', align = 'center', justify = 'center', wrap = 'nowrap', gap } = options;

  return {
    display: 'flex',
    flexDirection: direction,
    alignItems: align,
    justifyContent: justify,
    flexWrap: wrap,
    ...(gap !== undefined && { gap }),
  };
}

/**
 * Creates disabled state styles
 */
export function createDisabledStyles(opacity = 0.48) {
  return {
    opacity,
    cursor: 'not-allowed',
    pointerEvents: 'none' as const,
  };
}

/**
 * Creates border styles with theme-aware colors
 */
export interface BorderOptions {
  width?: number;
  style?: 'solid' | 'dashed' | 'dotted';
  color?: string;
  radius?: number;
}

export function createBorderStyles(theme: Theme, options: BorderOptions = {}) {
  const { width = 1, style = 'solid', color, radius } = options;

  return {
    border: `${width}px ${style} ${color || theme.palette.divider}`,
    ...(radius !== undefined && { borderRadius: theme.shape.borderRadius * radius }),
  };
}

/**
 * Creates input base styles
 */
export function createInputBaseStyles(theme: Theme) {
  return {
    ...theme.typography.body2,
    minHeight: 24,
    textAlign: 'center' as const,
    padding: theme.spacing(0.5, 0),
    fontWeight: theme.typography.fontWeightMedium,
  };
}

/**
 * Creates caption text styles
 */
export function createCaptionStyles(theme: Theme) {
  return {
    ...theme.typography.caption,
    width: '100%',
    display: 'flex',
    textAlign: 'center' as const,
    alignItems: 'center',
    gap: theme.spacing(0.5),
    justifyContent: 'center',
    marginTop: theme.spacing(-0.25),
    color: theme.palette.text.disabled,
    padding: theme.spacing(0, 0.5, 0.5, 0.5),
  };
}

/**
 * Creates helper text styles
 */
export function createHelperTextStyles(theme: Theme) {
  return {
    display: 'flex',
    alignItems: 'center',
    gap: theme.spacing(0.5),
  };
}

/**
 * Creates button base styles
 */
export interface ButtonBaseOptions {
  width?: number | string;
  height?: number | string;
  flexShrink?: number;
}

export function createButtonBaseStyles(options: ButtonBaseOptions = {}) {
  const { width, height, flexShrink } = options;

  return {
    ...(width !== undefined && { width }),
    ...(height !== undefined && { height }),
    ...(flexShrink !== undefined && { flexShrink }),
  };
}

/**
 * Creates container styles with background
 */
export function createContainerStyles(backgroundColor?: string) {
  return {
    ...createFlexStyles({ direction: 'column', align: 'center', justify: 'center' }),
    ...(backgroundColor && { backgroundColor }),
  };
}

/**
 * Creates divider styles
 */
export interface DividerOptions {
  orientation?: 'horizontal' | 'vertical';
  color?: string;
  width?: number;
}

export function createDividerStyles(options: DividerOptions = {}) {
  const { orientation = 'horizontal', color, width = 1 } = options;

  if (orientation === 'vertical') {
    return {
      borderLeft: `${width}px solid ${color || 'var(--divider-vertical-color)'}`,
      borderRight: `${width}px solid ${color || 'var(--divider-vertical-color)'}`,
    };
  }

  return {
    borderTop: `${width}px solid ${color || 'var(--divider-color)'}`,
    borderBottom: `${width}px solid ${color || 'var(--divider-color)'}`,
  };
}
