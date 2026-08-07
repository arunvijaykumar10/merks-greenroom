import type { CSSObject } from '@mui/material/styles';

import { styled } from '@mui/material/styles';
import ButtonBase from '@mui/material/ButtonBase';

import { createNavItem } from '../utils';
import { navItemStyles, navBasicClasses } from '../styles';
import { shouldForwardProp } from '../../shared/nav-item-base';
import { createOwnerState, createItemRootClasses } from '../../shared/nav-item-factory';
import {
  ItemInfo,
  ItemTexts,
  ItemCaptionText,
  ItemIconBase as ItemIcon,
  ItemTitleBase as ItemTitle,
  ItemArrowBase as ItemArrow,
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
  const itemProps = { ...ownerState };

  return (
    <ItemRoot
      aria-label={title}
      {...itemProps}
      {...navItem.baseProps}
      disableRipple={navItem.rootItem}
      className={createItemRootClasses(
        navBasicClasses.item.root,
        navBasicClasses.state,
        className,
        open,
        active,
        disabled
      )}
      sx={slotProps?.sx}
      {...other}
    >
      {icon && (
        <ItemIcon {...itemProps} className={navBasicClasses.item.icon} sx={slotProps?.icon}>
          {navItem.renderIcon}
        </ItemIcon>
      )}

      {title && (
        <ItemTexts {...itemProps} className={navBasicClasses.item.texts} sx={slotProps?.texts}>
          <ItemTitle {...itemProps} className={navBasicClasses.item.title} sx={slotProps?.title}>
            {title}
          </ItemTitle>

          {caption && !navItem.rootItem && (
            <ItemCaptionText
              {...itemProps}
              className={navBasicClasses.item.caption}
              sx={slotProps?.caption}
            >
              {caption}
            </ItemCaptionText>
          )}
        </ItemTexts>
      )}

      {info && (
        <ItemInfo {...itemProps} className={navBasicClasses.item.info} sx={slotProps?.info}>
          {navItem.renderInfo}
        </ItemInfo>
      )}

      {hasChild && (
        <ItemArrow
          {...itemProps}
          icon={navItem.rootItem ? 'eva:arrow-ios-downward-fill' : 'eva:arrow-ios-forward-fill'}
          className={navBasicClasses.item.arrow}
          sx={slotProps?.arrow}
        />
      )}
    </ItemRoot>
  );
}

/**
 * @slot root
 */
const ItemRoot = styled(ButtonBase, { shouldForwardProp })<StyledState>(({
  active,
  open,
  theme,
}) => {
  const rootItemStyles: CSSObject = {
    padding: 'var(--nav-item-root-padding)',
    borderRadius: 'var(--nav-item-radius)',
    transition: theme.transitions.create(['all'], { duration: theme.transitions.duration.shorter }),
    '&:hover': { opacity: 0.64 },
    ...(open && { opacity: 0.64 }),
    ...(active && { color: 'var(--nav-item-root-active-color)' }),
  };

  const subItemStyles: CSSObject = {
    width: '100%',
    color: 'var(--nav-item-sub-color)',
    padding: 'var(--nav-item-sub-padding)',
    borderRadius: 'var(--nav-item-sub-radius)',
    '&:hover': {
      color: 'var(--nav-item-sub-hover-color)',
      backgroundColor: 'var(--nav-item-sub-hover-bg)',
    },
    ...(open && {
      color: 'var(--nav-item-sub-open-color)',
      backgroundColor: 'var(--nav-item-sub-open-bg)',
    }),
    ...(active && {
      color: 'var(--nav-item-sub-active-color)',
      backgroundColor: 'var(--nav-item-sub-active-bg)',
    }),
  };

  return {
    variants: [
      { props: { variant: 'rootItem' }, style: rootItemStyles },
      { props: { variant: 'subItem' }, style: subItemStyles },
      { props: { disabled: true }, style: navItemStyles.disabled },
    ],
  };
});

// reused styled pieces:
// ItemIcon, ItemTexts, ItemTitle, ItemCaptionText, ItemInfo, ItemArrow
