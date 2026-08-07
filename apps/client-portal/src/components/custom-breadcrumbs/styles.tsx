import { styled } from '@mui/material/styles';

import { createHeading, createSeparator, createFlexContainer } from '../shared/styled-factories';

// ----------------------------------------------------------------------

export const BreadcrumbsRoot = createFlexContainer('column', 2);

export const BreadcrumbsHeading = createHeading('h4');

export const BreadcrumbsContainer = styled('div')(({ theme }) => ({
  display: 'flex',
  flexWrap: 'wrap',
  gap: theme.spacing(2),
  alignItems: 'flex-start',
  justifyContent: 'flex-end',
}));

export const BreadcrumbsContent = createFlexContainer('column', 2, { flex: '1 1 auto' });

export const BreadcrumbsSeparator = createSeparator(4);
