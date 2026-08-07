import type { ReactNode } from 'react';

import { Stack, Button } from '@mui/material';

import { Iconify } from 'src/components/iconify';

import { SectionLayout } from './SectionLayout';

interface ListSectionLayoutProps {
  title: string;
  isLoading?: boolean;
  isSubmitting?: boolean;
  onAdd?: () => void;
  addButtonText?: string;
  children: ReactNode;
}

export const ListSectionLayout = ({
  title,
  isLoading = false,
  isSubmitting = false,
  onAdd,
  addButtonText = 'Add',
  children,
}: ListSectionLayoutProps) => (
  <SectionLayout
    title={title}
    isLoading={isLoading}
    isSubmitting={isSubmitting}
    actions={
      onAdd && (
        <Button
          size="small"
          variant="outlined"
          startIcon={<Iconify icon="solar:add-circle-bold" />}
          onClick={onAdd}
          disabled={isSubmitting}
          sx={{
            borderRadius: 1.5,
            textTransform: 'none',
            fontWeight: 500,
          }}
        >
          {addButtonText}
        </Button>
      )
    }
  >
    <Stack spacing={2}>{children}</Stack>
  </SectionLayout>
);
