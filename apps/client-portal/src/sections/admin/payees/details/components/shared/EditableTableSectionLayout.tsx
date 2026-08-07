import type { ReactNode } from 'react';

import { Box, Stack, Button } from '@mui/material';

import { Iconify } from 'src/components/iconify';
import { EmptyContent } from 'src/components/empty-content';

import { SectionLayout } from './SectionLayout';

interface EditableTableSectionLayoutProps {
  title: string;
  isLoading?: boolean;
  hasData?: boolean;
  emptyTitle?: string;
  isComplete?: boolean;
  isEditing?: boolean;
  isSubmitting?: boolean;
  effectiveDate?: string | null;
  onSave?: () => void;
  onCancel?: () => void;
  onAddRow?: () => void;
  addButtonText?: string;
  addButtonDisabled?: boolean;
  showSaveButtons?: boolean;
  children: ReactNode;
}

export const EditableTableSectionLayout = ({
  title,
  isLoading = false,
  hasData = true,
  emptyTitle,
  isComplete = false,
  isEditing = false,
  isSubmitting = false,
  effectiveDate,
  onSave,
  onCancel,
  onAddRow,
  addButtonText = 'Add Row',
  addButtonDisabled = false,
  showSaveButtons = false,
  children,
}: EditableTableSectionLayoutProps) => (
  <SectionLayout
    title={title}
    isLoading={isLoading}
    isComplete={isComplete}
    isSubmitting={isSubmitting}
    effectiveDate={effectiveDate}
  >
    <Stack spacing={2}>
      {hasData ? (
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
      ) : (
        <EmptyContent title={emptyTitle || `No ${title.toLowerCase()} configured`} sx={{ py: 4 }} />
      )}

      <Stack direction="row" spacing={1} sx={{ justifyContent: 'flex-start' }}>
        {onAddRow && (
          <Button
            size="small"
            variant="outlined"
            startIcon={<Iconify icon="mingcute:add-line" />}
            onClick={onAddRow}
            disabled={addButtonDisabled || isSubmitting}
            sx={{
              textTransform: 'none',
              borderRadius: 1.5,
              fontWeight: 500,
              px: 2,
              py: 0.75,
              borderColor: 'grey.300',
              '&:hover': {
                borderColor: 'primary.main',
                backgroundColor: 'primary.lighter',
              },
            }}
          >
            {addButtonText}
          </Button>
        )}

        {showSaveButtons && (
          <>
            {onCancel && (
              <Button
                size="small"
                variant="outlined"
                color="inherit"
                startIcon={<Iconify icon="mingcute:close-line" />}
                onClick={onCancel}
                disabled={isSubmitting}
                sx={{
                  textTransform: 'none',
                  borderRadius: 1.5,
                  fontWeight: 500,
                  px: 2,
                  py: 0.75,
                  borderColor: 'grey.300',
                  '&:hover': {
                    borderColor: 'grey.400',
                    backgroundColor: 'grey.50',
                  },
                }}
              >
                Cancel
              </Button>
            )}
            {onSave && (
              <Button
                size="small"
                variant="contained"
                color="primary"
                startIcon={
                  <Iconify icon={isSubmitting ? 'solar:restart-bold' : 'eva:checkmark-fill'} />
                }
                onClick={onSave}
                disabled={isSubmitting}
                sx={{
                  textTransform: 'none',
                  borderRadius: 1.5,
                  fontWeight: 500,
                  px: 2,
                  py: 0.75,
                  boxShadow: 'none',
                  '&:hover': {
                    boxShadow: 1,
                  },
                  '& .iconify': isSubmitting
                    ? {
                        animation: 'spin 1s linear infinite',
                      }
                    : {},
                }}
              >
                Save
              </Button>
            )}
          </>
        )}
      </Stack>
    </Stack>
  </SectionLayout>
);
