import type { ReactNode } from 'react';

import { Box, Button } from '@mui/material';

import { Iconify } from 'src/components/iconify';

import { SectionLayout } from './SectionLayout';

interface TableSectionLayoutProps {
  title: string;
  isLoading?: boolean;
  isComplete?: boolean;
  isSubmitting?: boolean;
  onAdd?: (event: React.MouseEvent<HTMLElement>) => void;
  addButtonText?: string;
  addButtonDisabled?: boolean;
  children: ReactNode;
}

export const TableSectionLayout = ({
  title,
  isLoading = false,
  isComplete = false,
  isSubmitting = false,
  onAdd,
  addButtonText = 'Add',
  addButtonDisabled = false,
  children,
}: TableSectionLayoutProps) => (
  <SectionLayout
    title={title}
    isLoading={isLoading}
    isComplete={isComplete}
    isSubmitting={isSubmitting}
    actions={
      onAdd && (
        <Button
          size="small"
          variant="outlined"
          startIcon={<Iconify icon="mingcute:add-line" />}
          onClick={onAdd}
          disabled={addButtonDisabled || isSubmitting}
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
    <Box
      sx={{
        '& .MuiTable-root': {
          '& .MuiTableHead-root': {
            '& .MuiTableCell-root': {
              backgroundColor: 'grey.50',
              fontWeight: 600,
              fontSize: '0.875rem',
            },
          },
        },
      }}
    >
      {children}
    </Box>
  </SectionLayout>
);
