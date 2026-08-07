import { varAlpha } from 'minimal-shared/utils';

import { styled } from '@mui/material/styles';
import '@mui/material/themeCssVarsAugmentation';

import { markdownClasses } from './classes';
import {
  createCodeStyles,
  createListStyles,
  createHeadingStyles,
} from '../shared/markdown-style-utils';

// ----------------------------------------------------------------------

const MARGIN = '0.75em';

export const MarkdownRoot = styled('div')(({ theme }) => ({
  '> * + *': {
    marginTop: 0,
    marginBottom: MARGIN,
  },
  h1: createHeadingStyles(theme, 'h1', 40),
  h2: createHeadingStyles(theme, 'h2', 40),
  h3: createHeadingStyles(theme, 'h3', 24),
  h4: createHeadingStyles(theme, 'h4', 24),
  h5: createHeadingStyles(theme, 'h5', 24),
  h6: createHeadingStyles(theme, 'h6', 24),
  p: { ...theme.typography.body1, marginBottom: '1.25rem' },
  hr: {
    flexShrink: 0,
    borderWidth: 0,
    margin: '2em 0',
    msFlexNegative: 0,
    WebkitFlexShrink: 0,
    borderStyle: 'solid',
    borderBottomWidth: 'thin',
    borderColor: theme.vars.palette.divider,
  },
  [`& .${markdownClasses.content.image}`]: {
    width: '100%',
    height: 'auto',
    maxWidth: '100%',
    margin: 'auto auto 1.25em',
    borderRadius: Number(theme.shape.borderRadius) * 2,
  },
  '& ul': { listStyleType: 'disc' },
  '& ul, & ol': createListStyles(),
  '& blockquote': {
    lineHeight: 1.5,
    fontSize: '1.5em',
    margin: '24px auto',
    position: 'relative',
    fontFamily: 'Georgia, serif',
    padding: theme.spacing(3, 3, 3, 8),
    color: theme.vars.palette.text.secondary,
    borderLeft: `solid 8px ${varAlpha(theme.vars.palette.grey[500] as string, 0.08)}`,
    [theme.breakpoints.up('md')]: { width: '100%', maxWidth: 640 },
    '& p': { margin: 0, fontSize: 'inherit', fontFamily: 'inherit' },
    '&::before': {
      left: 16,
      top: -8,
      display: 'block',
      fontSize: '3em',
      content: String.raw`"\201C"`,
      position: 'absolute',
      color: theme.vars.palette.text.disabled,
    },
  },
  [`& .${markdownClasses.content.codeInline}`]: {
    ...createCodeStyles(theme, false),
    backgroundColor: varAlpha(theme.vars.palette.grey[500] as string, 0.2),
  },
  [`& .${markdownClasses.content.codeBlock}`]: createCodeStyles(theme, true),
  table: {
    width: '100%',
    borderCollapse: 'collapse',
    fontSize: theme.typography.body2.fontSize,
    border: `1px solid ${theme.vars.palette.divider}`,
    'th, td': {
      padding: theme.spacing(1),
      border: `1px solid ${theme.vars.palette.divider}`,
    },
    'tbody tr:nth-of-type(odd)': {
      backgroundColor: theme.vars.palette.grey[50],
      ...theme.applyStyles('dark', {
        backgroundColor: theme.vars.palette.grey[800],
      }),
    },
  },
  [`& .${markdownClasses.content.checkbox}`]: {
    cursor: 'pointer',
    position: 'relative',
    '&:before': {
      content: '""',
      top: -2,
      left: -2,
      width: 17,
      height: 17,
      borderRadius: 3,
      position: 'absolute',
      backgroundColor: theme.vars.palette.grey[300],
      ...theme.applyStyles('dark', {
        backgroundColor: theme.vars.palette.grey[700],
      }),
    },
    '&:checked': {
      '&:before': {
        backgroundColor: theme.vars.palette.primary.main,
      },
      '&:after': {
        top: 1,
        left: 5,
        width: 4,
        height: 9,
        content: '""',
        position: 'absolute',
        borderStyle: 'solid',
        transform: 'rotate(45deg)',
        borderWidth: '0 2px 2px 0',
        borderColor: theme.vars.palette.common.white,
      },
    },
  },
}));
