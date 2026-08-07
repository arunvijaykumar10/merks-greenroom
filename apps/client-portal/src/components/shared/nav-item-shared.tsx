import type { Theme, CSSObject } from '@mui/material/styles';

// Shared styles for navigation items
export const createRootItemStyles = (
  active: boolean,
  open: boolean,
  theme: Theme,
  customStyles?: CSSObject
): CSSObject => ({
  minHeight: 'var(--nav-item-root-height)',
  ...(open && {
    color: 'var(--nav-item-root-open-color)',
    backgroundColor: 'var(--nav-item-root-open-bg)',
  }),
  ...(active && {
    color: 'var(--nav-item-root-active-color)',
    backgroundColor: 'var(--nav-item-root-active-bg)',
    '&:hover': { backgroundColor: 'var(--nav-item-root-active-hover-bg)' },
    ...theme.applyStyles('dark', {
      color: 'var(--nav-item-root-active-color-on-dark)',
    }),
  }),
  ...customStyles,
});

export const createSubItemStyles = (
  active: boolean,
  open: boolean,
  theme: Theme,
  customStyles?: CSSObject
): CSSObject => ({
  minHeight: 'var(--nav-item-sub-height)',
  ...(open && {
    color: 'var(--nav-item-sub-open-color)',
    backgroundColor: 'var(--nav-item-sub-open-bg)',
  }),
  ...(active && {
    color: 'var(--nav-item-sub-active-color)',
    backgroundColor: 'var(--nav-item-sub-active-bg)',
  }),
  ...customStyles,
});

export const createBaseItemRootStyles = (theme: Theme): CSSObject => ({
  width: '100%',
  color: 'var(--nav-item-color)',
  borderRadius: 'var(--nav-item-radius)',
  '&:hover': { backgroundColor: 'var(--nav-item-hover-bg)' },
});
