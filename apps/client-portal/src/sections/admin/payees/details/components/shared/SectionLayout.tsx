import type { ReactNode } from 'react';

import { useMemo } from 'react';

import {
  Box,
  Chip,
  Paper,
  Stack,
  Button,
  Skeleton,
  Typography,
  ToggleButton,
  ToggleButtonGroup,
} from '@mui/material';

import { Iconify } from 'src/components/iconify';

import { useAuthContext } from 'src/auth/hooks';

// Add keyframes for spinner animation
const spinnerStyles = {
  '@keyframes spin': {
    '0%': { transform: 'rotate(0deg)' },
    '100%': { transform: 'rotate(360deg)' },
  },
};

interface SectionLayoutProps {
  title?: string;
  isLoading?: boolean;
  isEditing?: boolean;
  isComplete?: boolean;
  isSubmitting?: boolean;
  disabled?: boolean;
  onToggleEdit?: () => void;
  onSave?: () => void;
  onCancel?: () => void;
  children: ReactNode;
  actions?: ReactNode;
  payeeId?: number;
  effectiveDate?: string | null;
  showViewSwitcher?: boolean;
  selectedView?: 'new' | 'old';
  onViewChange?: (view: 'new' | 'old') => void;
}

export const SectionLayout = ({
  title,
  isLoading = false,
  isEditing = false,
  isComplete = false,
  isSubmitting = false,
  disabled = false,
  onToggleEdit,
  onSave,
  onCancel,
  children,
  actions,
  payeeId,
  effectiveDate,
  showViewSwitcher = false,
  selectedView = 'new',
  onViewChange,
}: SectionLayoutProps) => {
  const { currentCompany } = useAuthContext();
  const isCompanyUnionTransitionPending = useMemo(
    () => currentCompany?.union_transition_status === 'pending',
    [currentCompany?.union_transition_status]
  );
  const isCreateMode = useMemo(() => !payeeId, [payeeId]);
  if (isLoading) {
    return (
      <Paper sx={{ p: 3, mb: 3 }}>
        <Skeleton variant="text" width={200} height={32} sx={{ mb: 2 }} />
        <Stack spacing={2}>
          <Box>
            <Skeleton variant="text" width={120} height={20} />
            <Skeleton variant="text" width={180} height={24} sx={{ mt: 0.5 }} />
          </Box>
          <Box>
            <Skeleton variant="text" width={120} height={20} />
            <Skeleton variant="text" width={180} height={24} sx={{ mt: 0.5 }} />
          </Box>
          <Box>
            <Skeleton variant="text" width={120} height={20} />
            <Skeleton variant="text" width={180} height={24} sx={{ mt: 0.5 }} />
          </Box>
        </Stack>
      </Paper>
    );
  }

  return (
    <Paper
      elevation={0}
      sx={{
        p: 3,
        border: 1,
        borderColor: 'divider',
        borderRadius: 2,
        backgroundColor: 'background.paper',
        ...spinnerStyles,
      }}
    >
      <Stack direction="row" alignItems="center" justifyContent="space-between" sx={{ mb: 3 }}>
        {title && (
          <Stack direction="row" alignItems="center" spacing={1}>
            <Typography
              variant="h6"
              sx={{
                fontWeight: 700,
                color: 'text.primary',
              }}
            >
              {title}
            </Typography>
            {effectiveDate && isCompanyUnionTransitionPending && (
              <Chip
                icon={<Iconify icon="heroicons:calendar-days" width={14} height={14} />}
                label={`Effective Date: ${effectiveDate}`}
                size="small"
                color="primary"
                sx={{
                  fontSize: '0.75rem',
                  fontWeight: 600,
                  height: 24,
                  borderRadius: 1.5,
                }}
              />
            )}
          </Stack>
        )}

        <Stack direction="row" spacing={1} alignItems="center">
          {actions}

          {!isCreateMode && onToggleEdit && (
            <>
              {isEditing ? (
                <Stack direction="row" spacing={1}>
                  {onCancel && (
                    <Box>
                      <Button
                        size="small"
                        variant="outlined"
                        color="inherit"
                        disabled={isSubmitting}
                        startIcon={<Iconify icon="mingcute:close-line" />}
                        onClick={onCancel}
                        sx={{
                          textTransform: 'none',
                          borderRadius: 1.5,
                          fontWeight: 500,
                          px: 2,
                          borderColor: 'grey.300',
                          '&:hover': {
                            borderColor: 'grey.400',
                            backgroundColor: 'grey.50',
                          },
                        }}
                      >
                        Cancel
                      </Button>
                    </Box>
                  )}
                  {onSave && (
                    <Box>
                      <Button
                        size="small"
                        variant="contained"
                        color="primary"
                        disabled={isSubmitting}
                        startIcon={
                          <Iconify
                            icon={isSubmitting ? 'solar:restart-bold' : 'eva:checkmark-fill'}
                          />
                        }
                        onClick={onSave}
                        sx={{
                          textTransform: 'none',
                          borderRadius: 1.5,
                          fontWeight: 500,
                          px: 2,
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
                        {isSubmitting ? 'Saving...' : 'Save'}
                      </Button>
                    </Box>
                  )}
                </Stack>
              ) : (
                <Box>
                  <Button
                    size="small"
                    variant="outlined"
                    color="inherit"
                    disabled={isSubmitting || disabled}
                    startIcon={<Iconify icon="solar:pen-bold" />}
                    onClick={onToggleEdit}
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
                    Edit
                  </Button>
                </Box>
              )}
            </>
          )}
          {showViewSwitcher && onViewChange && (
            <ToggleButtonGroup
              value={selectedView}
              exclusive
              onChange={(_, value) => value && onViewChange(value)}
              size="small"
              sx={{
                '& .MuiToggleButtonGroup-root': {
                  borderRadius: 2,
                },
                '& .MuiToggleButton-root': {
                  px: 2.5,
                  fontSize: '0.875rem',
                  fontWeight: 600,
                  textTransform: 'none',
                  border: '1px solid',
                  borderColor: 'divider',
                  color: 'text.secondary',
                  minWidth: 80,
                  transition: 'all 0.2s ease-in-out',
                  '&:first-of-type': {
                    borderTopLeftRadius: 8,
                    borderBottomLeftRadius: 8,
                  },
                  '&:last-of-type': {
                    borderTopRightRadius: 8,
                    borderBottomRightRadius: 8,
                  },
                  '&.Mui-selected': {
                    backgroundColor: 'primary.main',
                    color: 'primary.contrastText',
                    borderColor: 'primary.main',
                    fontWeight: 700,
                    transform: 'scale(1.02)',
                    '&:hover': {
                      backgroundColor: 'primary.dark',
                      borderColor: 'primary.dark',
                    },
                  },
                  '&:hover': {
                    backgroundColor: 'action.hover',
                    borderColor: 'primary.light',
                    transform: 'translateY(-1px)',
                  },
                },
              }}
            >
              <ToggleButton value="new">Current</ToggleButton>
              <ToggleButton value="old">Previous</ToggleButton>
            </ToggleButtonGroup>
          )}
        </Stack>
      </Stack>

      <Box sx={{ pointerEvents: isSubmitting ? 'none' : 'auto', opacity: isSubmitting ? 0.7 : 1 }}>
        {children}
      </Box>
    </Paper>
  );
};
