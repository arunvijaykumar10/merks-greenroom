import { varAlpha } from 'minimal-shared/utils';

import { styled } from '@mui/material/styles';

import { getUploadStateStyles } from '../../shared/upload-styles';

// ----------------------------------------------------------------------

export const UploadArea = styled('div')(({ theme }) => ({
  width: 64,
  height: 64,
  flexShrink: 0,
  display: 'flex',
  cursor: 'pointer',
  alignItems: 'center',
  justifyContent: 'center',
  borderRadius: theme.shape.borderRadius,
  color: theme.vars.palette.text.disabled,
  backgroundColor: varAlpha(theme.vars.palette.grey['500Channel'], 0.08),
  border: `dashed 1px ${varAlpha(theme.vars.palette.grey['500Channel'], 0.2)}`,
  ...getUploadStateStyles(theme),
}));
