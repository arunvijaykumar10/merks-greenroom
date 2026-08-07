import Tooltip from '@mui/material/Tooltip';
import { styled } from '@mui/material/styles';
import ButtonBase from '@mui/material/ButtonBase';

import { createNavItem } from '../utils';
import { navItemStyles, navSectionClasses } from '../styles';
import { shouldForwardProp } from '../../shared/nav-item-base';
import { createOwnerState, createItemRootClasses } from '../../shared/nav-item-factory';
import {
  createSubItemStyles,
  createRootItemStyles,
  createBaseItemRootStyles,
} from '../../shared/nav-item-shared';
import {
  ItemInfo,
  ItemIconBase,
  ItemTitleBase,
  ItemArrowBase,
  ItemCaptionIconBase,
} from '../../shared/nav-item-styled';

import type { NavItemProps } from '../types';
import type { StyledState } from '../../shared/nav-item-base';

// ----------------------------------------------------------------------

export function NavItem({
  path,
  icon,
  info,
  title,
  caption,
  /********/
  open,
  active,
  disabled,
  /********/
  depth,
  render,
  hasChild,
  slotProps,
  className,
  externalLink,
  enabledRootRedirect,
  ...other
}: NavItemProps) {
  const navItem = createNavItem({
    path,
    icon,
    info,
    depth: depth ?? 1,
    render,
    hasChild,
    externalLink,
    enabledRootRedirect,
  });

  const ownerState = createOwnerState(open, active, disabled, navItem.rootItem);

  return (
    <ItemRoot
      aria-label={title}
      {...ownerState}
      {...navItem.baseProps}
      className={createItemRootClasses(
        navSectionClasses.item.root,
        navSectionClasses.state,
        className,
        open,
        active,
        disabled
      )}
      sx={slotProps?.sx}
      {...other}
    >
      {icon && (
        <ItemIcon {...ownerState} className={navSectionClasses.item.icon} sx={slotProps?.icon}>
          {navItem.renderIcon}
        </ItemIcon>
      )}

      {title && (
        <ItemTitle {...ownerState} className={navSectionClasses.item.title} sx={slotProps?.title}>
          {title}
        </ItemTitle>
      )}

      {caption && (
        <Tooltip title={caption} arrow>
          <ItemCaptionIcon
            {...ownerState}
            icon="eva:info-outline"
            className={navSectionClasses.item.caption}
            sx={slotProps?.caption}
          />
        </Tooltip>
      )}

      {info && (
        <ItemInfo {...ownerState} className={navSectionClasses.item.info} sx={slotProps?.info}>
          {navItem.renderInfo}
        </ItemInfo>
      )}

      {hasChild && (
        <ItemArrow
          {...ownerState}
          icon={navItem.rootItem ? 'eva:arrow-ios-downward-fill' : 'eva:arrow-ios-forward-fill'}
          className={navSectionClasses.item.arrow}
          sx={slotProps?.arrow}
        />
      )}
    </ItemRoot>
  );
}

/**
 * @slot root
 */
const ItemRoot = styled(ButtonBase, { shouldForwardProp })<StyledState>(
  ({ active = false, open = false, theme }) => ({
    ...createBaseItemRootStyles(theme),
    flexShrink: 0,
    variants: [
      {
        props: { variant: 'rootItem' },
        style: createRootItemStyles(active, open, theme, {
          padding: 'var(--nav-item-root-padding)',
        }),
      },
      {
        props: { variant: 'subItem' },
        style: createSubItemStyles(active, open, theme, {
          padding: 'var(--nav-item-sub-padding)',
          color: theme.vars.palette.text.secondary,
        }),
      },
      { props: { disabled: true }, style: navItemStyles.disabled },
    ],
  })
);

// reuse base styled items and apply small horizontal-specific tweaks
const ItemIcon = styled(ItemIconBase, { shouldForwardProp })<StyledState>(() => ({
  margin: 'var(--nav-icon-root-margin)',
  variants: [{ props: { variant: 'subItem' }, style: { margin: 'var(--nav-icon-sub-margin)' } }],
}));

const ItemTitle = styled(ItemTitleBase, { shouldForwardProp })<StyledState>(({ theme }) => ({
  whiteSpace: 'nowrap',
  variants: [
    { props: { active: true }, style: { fontWeight: theme.typography.fontWeightSemiBold } },
  ],
}));

const ItemCaptionIcon = styled(ItemCaptionIconBase, { shouldForwardProp })<StyledState>(
  ({ theme }) => ({
    variants: [{ props: { variant: 'rootItem' }, style: { marginLeft: theme.spacing(0.75) } }],
  })
);

const ItemArrow = styled(ItemArrowBase, { shouldForwardProp })<StyledState>(({ theme }) => ({
  variants: [{ props: { variant: 'subItem' }, style: { marginRight: theme.spacing(-0.5) } }],
}));
