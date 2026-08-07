import type { Theme, CSSObject } from '@mui/material/styles';

import { createDisabledStyles } from './style-utils';

// ----------------------------------------------------------------------

type NavItemStyles = {
  icon: CSSObject;
  info: CSSObject;
  texts: CSSObject;
  disabled: CSSObject;
  captionIcon: CSSObject;
  title: (theme: Theme) => CSSObject;
  arrow: (theme: Theme) => CSSObject;
  captionText: (theme: Theme) => CSSObject;
};

const createFlexItem = (size: number, marginLeft?: string): CSSObject => ({
  width: size,
  height: size,
  flexShrink: 0,
  display: 'inline-flex',
  ...(marginLeft && { marginLeft }),
});

export const navItemStyles: NavItemStyles = {
  icon: createFlexItem(22),
  texts: { flex: '1 1 auto', display: 'inline-flex', flexDirection: 'column' },
  title: (theme: Theme) => ({ ...theme.mixins.maxLine({ line: 1 }), flex: '1 1 auto' }),
  info: {
    fontSize: 12,
    flexShrink: 0,
    fontWeight: 600,
    marginLeft: '6px',
    lineHeight: 18 / 12,
    display: 'inline-flex',
  },
  arrow: (theme: Theme) => ({
    ...createFlexItem(16, '6px'),
    ...(theme.direction === 'rtl' && { transform: 'scaleX(-1)' }),
  }),
  captionIcon: createFlexItem(16),
  captionText: (theme: Theme) => ({
    ...theme.mixins.maxLine({ line: 1 }),
    ...theme.typography.caption,
  }),
  disabled: createDisabledStyles(),
};
