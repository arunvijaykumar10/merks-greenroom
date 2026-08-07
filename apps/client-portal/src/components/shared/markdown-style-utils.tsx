import type { Theme, CSSObject } from '@mui/material/styles';

export const createHeadingStyles = (
  theme: Theme,
  variant: keyof Theme['typography'],
  marginTop: number,
  marginBottom: number = 8
): CSSObject => {
  const typography = theme.typography[variant];
  return {
    ...(typeof typography === 'object' ? typography : {}),
    marginTop,
    marginBottom,
  };
};

export const createCodeStyles = (theme: Theme, isBlock: boolean = false): CSSObject => {
  if (isBlock) {
    return {
      position: 'relative',
      '& pre': {
        overflowX: 'auto',
        padding: theme.spacing(3),
        color: theme.vars.palette.common.white,
        borderRadius: theme.shape.borderRadius,
        fontFamily: "'JetBrainsMono', monospace",
        backgroundColor: theme.vars.palette.grey[900],
        '& code': { fontSize: theme.typography.body2.fontSize },
        ...theme.applyStyles('dark', {
          backgroundColor: theme.vars.palette.grey[800],
        }),
      },
    };
  }

  return {
    padding: theme.spacing(0.25, 0.5),
    color: theme.vars.palette.text.secondary,
    fontSize: theme.typography.body2.fontSize,
    borderRadius: Number(theme.shape.borderRadius) / 2,
  };
};

export const createListStyles = (): CSSObject => ({
  paddingLeft: 16,
  '& > li': {
    lineHeight: 2,
    '& > p': {
      margin: 0,
      display: 'inline-block',
    },
  },
});
