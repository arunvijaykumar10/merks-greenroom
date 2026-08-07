import Badge from '@mui/material/Badge';
import Tooltip from '@mui/material/Tooltip';
import { styled } from '@mui/material/styles';
import ButtonBase from '@mui/material/ButtonBase';

import { shouldForwardProp } from './nav-item-base';
import { createNavItem } from '../nav-section/utils';
import { navItemStyles, navSectionClasses } from '../nav-section/styles';
import { createOwnerState, createItemRootClasses } from './nav-item-factory';
import {
  createSubItemStyles,
  createRootItemStyles,
  createBaseItemRootStyles,
} from './nav-item-shared';
import {
  ItemInfo,
  ItemTexts,
  ItemIconBase,
  ItemTitleBase,
  ItemArrowBase,
  ItemCaptionText,
  ItemCaptionIconBase,
} from './nav-item-styled';

import type { StyledState } from './nav-item-base';
import type { NavItemProps } from '../nav-section/types';

// ----------------------------------------------------------------------

interface BaseNavItemProps extends NavItemProps {
  variant: 'mini' | 'vertical';
}

export function BaseNavItem({
  path,
  icon,
  info,
  title,
  caption,
  badge,
  tooltip,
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
  variant,
  ...other
}: Readonly<BaseNavItemProps>) {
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

  const renderIcon = () => {
    if (!icon) return null;

    const IconComponent = variant === 'mini' ? MiniItemIcon : VerticalItemIcon;

    return (
      <IconComponent {...ownerState} className={navSectionClasses.item.icon} sx={slotProps?.icon}>
        {badge ? (
          <Badge badgeContent={badge} color="error">
            {navItem.renderIcon}
          </Badge>
        ) : (
          navItem.renderIcon
        )}
      </IconComponent>
    );
  };

  const renderTitle = () => {
    if (!title) return null;

    const TitleComponent = variant === 'mini' ? MiniItemTitle : VerticalItemTitle;
    const titleSx = variant === 'vertical' ? { ...slotProps?.title, ml: 1 } : slotProps?.title;

    return (
      <TitleComponent {...ownerState} className={navSectionClasses.item.title} sx={titleSx}>
        {title}
      </TitleComponent>
    );
  };

  const renderCaption = () => {
    if (!caption) return null;

    if (variant === 'mini') {
      return (
        <Tooltip title={caption} arrow placement="right">
          <MiniItemCaptionIcon
            {...ownerState}
            icon="eva:info-outline"
            className={navSectionClasses.item.caption}
            sx={slotProps?.caption}
          />
        </Tooltip>
      );
    }

    return (
      <Tooltip title={caption} placement="top-start">
        <ItemCaptionText
          {...ownerState}
          className={navSectionClasses.item.caption}
          sx={slotProps?.caption}
        >
          {caption}
        </ItemCaptionText>
      </Tooltip>
    );
  };

  const renderArrow = () => {
    if (!hasChild) return null;

    const ArrowComponent = variant === 'mini' ? MiniItemArrow : VerticalItemArrow;
    const arrowIcon =
      variant === 'vertical' && open ? 'eva:arrow-ios-downward-fill' : 'eva:arrow-ios-forward-fill';

    return (
      <ArrowComponent
        {...ownerState}
        icon={arrowIcon}
        className={navSectionClasses.item.arrow}
        sx={slotProps?.arrow}
      />
    );
  };

  const ItemRootComponent = variant === 'mini' ? MiniItemRoot : VerticalItemRoot;

  const itemContent = (
    <ItemRootComponent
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
      {renderIcon()}

      {variant === 'vertical' && title && (
        <ItemTexts {...ownerState} className={navSectionClasses.item.texts} sx={slotProps?.texts}>
          {renderTitle()}
          {renderCaption()}
        </ItemTexts>
      )}

      {variant === 'mini' && renderTitle()}
      {variant === 'mini' && renderCaption()}

      {info && (variant === 'vertical' || !navItem.rootItem) && (
        <ItemInfo {...ownerState} className={navSectionClasses.item.info} sx={slotProps?.info}>
          {navItem.renderInfo}
        </ItemInfo>
      )}

      {renderArrow()}
    </ItemRootComponent>
  );

  if (tooltip && disabled) {
    return (
      <Tooltip title={tooltip}>
        <span>{itemContent}</span>
      </Tooltip>
    );
  }

  return itemContent;
}

// Vertical-specific styled components
const VerticalItemRoot = styled(ButtonBase, { shouldForwardProp })<StyledState>(
  ({ active, open, theme }) => ({
    ...createBaseItemRootStyles(theme),
    paddingTop: 'var(--nav-item-pt)',
    paddingLeft: 'var(--nav-item-pl)',
    paddingRight: 'var(--nav-item-pr)',
    paddingBottom: 'var(--nav-item-pb)',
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
            left: 0,
            content: '""',
            position: 'absolute',
            width: 'var(--nav-bullet-size)',
            height: 'var(--nav-bullet-size)',
            backgroundColor: 'var(--nav-bullet-light-color)',
            mask: `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='14' height='14' fill='none' viewBox='0 0 14 14'%3E%3Cpath d='M1 1v4a8 8 0 0 0 8 8h4' stroke='%23efefef' stroke-width='2' stroke-linecap='round'/%3E%3C/svg%3E") no-repeat 50% 50%/100% auto`,
            WebkitMask: `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='14' height='14' fill='none' viewBox='0 0 14 14'%3E%3Cpath d='M1 1v4a8 8 0 0 0 8 8h4' stroke='%23efefef' stroke-width='2' stroke-linecap='round'/%3E%3C/svg%3E") no-repeat 50% 50%/100% auto`,
            transform:
              theme.direction === 'rtl'
                ? 'translate(calc(var(--nav-bullet-size) * 1), calc(var(--nav-bullet-size) * -0.4)) scaleX(-1)'
                : 'translate(calc(var(--nav-bullet-size) * -1), calc(var(--nav-bullet-size) * -0.4))',
            ...theme.applyStyles('dark', {
              backgroundColor: 'var(--nav-bullet-dark-color)',
            }),
          },
        },
      },
      { props: { disabled: true }, style: navItemStyles.disabled },
    ],
  })
);

const VerticalItemIcon = ItemIconBase;
const VerticalItemTitle = ItemTitleBase;
const VerticalItemArrow = ItemArrowBase;

// Mini-specific styled components
const MiniItemRoot = styled(ButtonBase, { shouldForwardProp })<StyledState>(
  ({ active, open, theme }) => ({
    ...createBaseItemRootStyles(theme),
    variants: [
      {
        props: { variant: 'rootItem' },
        style: createRootItemStyles(active ?? false, open ?? false, theme, {
          textAlign: 'center',
          flexDirection: 'column',
          padding: 'var(--nav-item-root-padding)',
        }),
      },
      {
        props: { variant: 'subItem' },
        style: createSubItemStyles(active ?? false, open ?? false, theme, {
          padding: 'var(--nav-item-sub-padding)',
          color: theme.vars.palette.text.secondary,
        }),
      },
      { props: { disabled: true }, style: navItemStyles.disabled },
    ],
  })
);

const MiniItemIcon = styled(ItemIconBase, { shouldForwardProp })<StyledState>(() => ({
  margin: 'var(--nav-icon-root-margin)',
  variants: [{ props: { variant: 'subItem' }, style: { margin: 'var(--nav-icon-sub-margin)' } }],
}));

const MiniItemTitle = styled(ItemTitleBase, { shouldForwardProp })<StyledState>(
  ({ active, theme }) => ({
    lineHeight: '16px',
    fontSize: theme.typography.pxToRem(10),
    fontWeight: theme.typography.fontWeightSemiBold,
    variants: [
      {
        props: { variant: 'rootItem' },
        style: { ...(active && { fontWeight: theme.typography.fontWeightBold }) },
      },
      {
        props: { variant: 'subItem' },
        style: {
          ...theme.typography.body2,
          fontWeight: theme.typography.fontWeightMedium,
          ...(active && { fontWeight: theme.typography.fontWeightSemiBold }),
        },
      },
    ],
  })
);

const MiniItemCaptionIcon = styled(ItemCaptionIconBase, { shouldForwardProp })<StyledState>(
  ({ theme }) => ({
    variants: [
      { props: { variant: 'rootItem' }, style: { top: 11, left: 6, position: 'absolute' } },
    ],
  })
);

const MiniItemArrow = styled(ItemArrowBase, { shouldForwardProp })<StyledState>(({ theme }) => ({
  variants: [
    {
      props: { variant: 'rootItem' },
      style: {
        margin: 0,
        top: 11,
        right: 6,
        position: 'absolute',
      },
    },
    { props: { variant: 'subItem' }, style: { marginRight: theme.spacing(-0.5) } },
  ],
}));
