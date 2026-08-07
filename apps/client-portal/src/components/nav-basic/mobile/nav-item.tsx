import Tooltip from '@mui/material/Tooltip';
import { styled } from '@mui/material/styles';
import ButtonBase from '@mui/material/ButtonBase';

import { createNavItem } from '../utils';
import { navItemStyles, navBasicClasses } from '../styles';
import { shouldForwardProp } from '../../shared/nav-item-base';
import { createOwnerState, createItemRootClasses } from '../../shared/nav-item-factory';
import { createSubItemStyles, createRootItemStyles } from '../../shared/nav-item-shared';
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

  return (
    <ItemRoot
      aria-label={title}
      {...ownerState}
      {...navItem.baseProps}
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
        <ItemIcon {...ownerState} className={navBasicClasses.item.icon} sx={slotProps?.icon}>
          {navItem.renderIcon}
        </ItemIcon>
      )}

      {title && (
        <ItemTexts {...ownerState} className={navBasicClasses.item.texts} sx={slotProps?.texts}>
          <ItemTitle {...ownerState} className={navBasicClasses.item.title} sx={slotProps?.title}>
            {title}
          </ItemTitle>

          {caption && (
            <Tooltip title={caption} placement="top-start">
              <ItemCaptionText
                {...ownerState}
                className={navBasicClasses.item.caption}
                sx={slotProps?.caption}
              >
                {caption}
              </ItemCaptionText>
            </Tooltip>
          )}
        </ItemTexts>
      )}

      {info && (
        <ItemInfo {...ownerState} className={navBasicClasses.item.info} sx={slotProps?.info}>
          {navItem.renderInfo}
        </ItemInfo>
      )}

      {hasChild && (
        <ItemArrow
          {...ownerState}
          icon={open ? 'eva:arrow-ios-downward-fill' : 'eva:arrow-ios-forward-fill'}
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
const ItemRoot = styled(ButtonBase, { shouldForwardProp })<StyledState>(
  ({ open, theme, active }) => ({
    width: '100%',
    color: 'var(--nav-item-color)',
    borderRadius: 'var(--nav-item-radius)',
    paddingTop: 'var(--nav-item-pt)',
    paddingLeft: 'var(--nav-item-pl)',
    paddingRight: 'var(--nav-item-pr)',
    paddingBottom: 'var(--nav-item-pb)',
    '&:hover': { backgroundColor: 'var(--nav-item-hover-color)' },
    variants: [
      {
        props: { variant: 'rootItem' },
        style: createRootItemStyles(active ?? false, open ?? false, theme),
      },
      {
        props: { variant: 'subItem' },
        style: {
          ...createSubItemStyles(active ?? false, open ?? false, theme),
          '&::before': {
            width: 3,
            left: -13,
            height: 16,
            content: '""',
            borderRadius: 3,
            position: 'absolute',
            backgroundColor: 'currentColor',
            transform: active ? 'scale(1)' : 'scale(0)',
            transition: theme.transitions.create(['transform'], {
              duration: theme.transitions.duration.short,
            }),
          },
        },
      },
      { props: { disabled: true }, style: navItemStyles.disabled },
    ],
  })
);

// reused styled pieces:
// ItemIcon, ItemTexts, ItemTitle, ItemCaptionText, ItemInfo, ItemArrow
