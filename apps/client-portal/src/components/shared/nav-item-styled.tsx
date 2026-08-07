import { styled } from '@mui/material/styles';

import { Iconify } from '../iconify';
import { navItemStyles } from './nav-item-styles';
import { shouldForwardProp, getItemIconStyles, getItemTitleStyles } from './nav-item-base';

import type { StyledState } from './nav-item-base';

// Shared styled pieces used across nav item implementations to avoid duplication

export const ItemIconBase = styled('span', { shouldForwardProp })<StyledState>(() => ({
  ...navItemStyles.icon,
  ...getItemIconStyles(),
}));

export const ItemTexts = styled('span', { shouldForwardProp })<StyledState>(() => ({
  ...navItemStyles.texts,
}));

export const ItemTitleBase = styled('span', { shouldForwardProp })<StyledState>(({ theme }) => ({
  ...navItemStyles.title(theme),
  ...getItemTitleStyles(theme),
  variants: [
    { props: { active: true }, style: { fontWeight: theme.typography.fontWeightSemiBold } },
  ],
}));

export const ItemCaptionText = styled('span', { shouldForwardProp })<StyledState>(({ theme }) => ({
  ...navItemStyles.captionText(theme),
  color: 'var(--nav-item-caption-color)',
}));

export const ItemInfo = styled('span', { shouldForwardProp })<StyledState>(() => ({
  ...navItemStyles.info,
}));

export const ItemArrowBase = styled(Iconify, { shouldForwardProp })<StyledState>(({ theme }) => ({
  ...navItemStyles.arrow(theme),
}));

export const ItemCaptionIconBase = styled(Iconify, { shouldForwardProp })<StyledState>(
  ({ theme }) => ({
    ...navItemStyles.captionIcon,
    color: 'var(--nav-item-caption-color)',
  })
);

export default {};
