import type { Theme } from '@mui/material/styles';

import { styled } from '@mui/material/styles';

export const createFlexContainer = (
  direction: 'row' | 'column' = 'row',
  gap: number = 2,
  additionalStyles?: any
) =>
  styled('div')(({ theme }) => ({
    display: 'flex',
    flexDirection: direction,
    gap: theme.spacing(gap),
    ...additionalStyles,
  }));

export const createHeading = (variant: keyof Theme['typography'] = 'h4') =>
  styled('h6')(({ theme }) => {
    const typography = theme.typography[variant];
    return {
      ...(typeof typography === 'object' ? typography : {}),
      margin: 0,
      padding: 0,
      display: 'inline-flex',
    };
  });

export const createSeparator = (size: number = 4) =>
  styled('span')(({ theme }) => ({
    width: size,
    height: size,
    borderRadius: '50%',
    backgroundColor: theme.palette.text.disabled,
  }));
