import type { Theme, SxProps } from '@mui/material/styles';

// ----------------------------------------------------------------------

export interface IllustrationStyleOptions {
  width?: number;
  includePrimaryLighter?: boolean;
}

export function createIllustrationStyles(
  sx?: SxProps<Theme>,
  options: IllustrationStyleOptions = {}
): SxProps<Theme> {
  const { width = 320, includePrimaryLighter = false } = options;

  const baseStyles = (theme: Theme) => ({
    '--primary-light': theme.vars.palette.primary.light,
    '--primary-main': theme.vars.palette.primary.main,
    '--primary-dark': theme.vars.palette.primary.dark,
    '--primary-darker': theme.vars.palette.primary.darker,
    ...(includePrimaryLighter && {
      '--primary-lighter': theme.vars.palette.primary.lighter,
    }),
    width,
    maxWidth: 1,
    flexShrink: 0,
    height: 'auto',
  });

  return [baseStyles, ...(Array.isArray(sx) ? sx : [sx])];
}
