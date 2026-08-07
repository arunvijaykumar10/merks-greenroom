import type { PaletteColor } from '@mui/material';

import { useMemo, useCallback } from 'react';

import { Box, Card, Button, Typography, CardContent } from '@mui/material';

import { getStatusColor } from 'src/utils/company-status';

import { Iconify } from 'src/components/iconify';

interface ReviewStatusCardProps {
  status: string;
  notes?: string | null;
  onSubmit: () => void;
  disabled: boolean;
}

const getStatusConfig = (status: string, disabled: boolean) => {
  switch (status) {
    case 'in_review':
      return {
        icon: 'solar:restart-bold' as const,
        title: 'Under Review',
        message: 'TrackC is reviewing your information. It can take 2-3 working days',
        iconProps: {
          sx: {
            color: 'info.main',
            animation: 'spin 3s linear infinite',
            '@keyframes spin': {
              '0%': { transform: 'rotate(0deg)' },
              '100%': { transform: 'rotate(360deg)' },
            },
          },
        },
      };
    case 'submitted':
      return {
        icon: 'solar:clock-circle-bold' as const,
        title: 'Submission Received',
        message: 'Your submission has been received and is pending review.',
        iconProps: { sx: { color: 'secondary.main' } },
      };
    case 'approved':
      return {
        icon: 'solar:check-circle-bold' as const,
        title: 'Approved',
        message: 'Your company has been approved! You can now start using TrackC.',
        iconProps: { sx: { color: 'success.main' } },
      };
    case 'changes_requested':
      return {
        icon: 'solar:danger-bold' as const,
        title: 'Changes Requested',
        message: 'Your submission needs attention. Please review and resubmit.',
        iconProps: { sx: { color: 'error.main' } },
      };
    case 'draft':
    default:
      return {
        icon: 'solar:file-text-bold' as const,
        title: disabled ? 'Draft Incomplete' : 'Draft Complete',
        message: disabled
          ? 'Please complete all required sections before submission.'
          : 'Your draft is ready for submission.',
        iconProps: { sx: { color: 'warning.main' } },
      };
  }
};

export const ReviewStatusCard = ({ status, notes, onSubmit, disabled }: ReviewStatusCardProps) => {
  const colorKey = useMemo(() => getStatusColor(status), [status]);
  const config = useMemo(() => getStatusConfig(status, disabled), [status, disabled]);

  const buttonStyles = useMemo(
    () => ({
      fontWeight: 500,
      bgcolor: status === 'changes_requested' ? 'error.lighter' : 'warning.lighter',
      color: status === 'changes_requested' ? 'error.main' : 'warning.main',
      '&:hover': {
        bgcolor: status === 'changes_requested' ? 'error.light' : 'warning.light',
      },
    }),
    [status]
  );

  const handleSubmit = useCallback(() => {
    onSubmit();
  }, [onSubmit]);

  const showSubmitButton = status === 'changes_requested' || status === 'draft';
  const buttonText =
    status === 'changes_requested' ? 'Resubmit for Review' : 'Send to Greenroom for Review';

  return (
    <Card
      variant="outlined"
      sx={{
        minHeight: 100,
        bgcolor: (theme) => {
          const palette = theme.palette[colorKey as keyof typeof theme.palette] as PaletteColor;
          return theme.palette.mode === 'dark'
            ? `${palette?.dark || theme.palette.grey[800]}25`
            : `${palette?.light || theme.palette.grey[100]}25`;
        },
        boxShadow: (theme) => {
          const palette = theme.palette[colorKey as keyof typeof theme.palette] as PaletteColor;
          return `0 2px 8px ${palette?.main || theme.palette.grey[400]}20`;
        },
        borderColor: (theme) => {
          const palette = theme.palette[colorKey as keyof typeof theme.palette] as PaletteColor;
          return `${palette?.light || theme.palette.grey[300]}60`;
        },
        position: 'relative',
        overflow: 'hidden',
        '&::before': {
          content: '""',
          position: 'absolute',
          top: 0,
          right: 0,
          width: 60,
          height: 60,
          background: (theme) => {
            const palette = theme.palette[colorKey as keyof typeof theme.palette] as PaletteColor;
            return `${palette?.main || theme.palette.grey[400]}08`;
          },
          borderRadius: '0 0 0 100%',
        },
      }}
    >
      <CardContent>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 2.5 }}>
          <Box sx={{ display: 'flex', alignItems: 'center', minWidth: 40 }}>
            <Iconify icon={config.icon} width={28} height={28} {...config.iconProps} />
          </Box>

          <Box
            sx={{
              flex: 1,
              minHeight: 60,
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'center',
            }}
          >
            <Typography
              variant="body2"
              color="text.secondary"
              sx={{ mb: notes ? 1.5 : 2, lineHeight: 1.4 }}
            >
              {config.message}
            </Typography>

            {status === 'changes_requested' && (
              <Typography
                variant="body2"
                sx={{
                  color: 'error.main',
                  mb: 1.5,
                  p: 1.2,
                  bgcolor: 'error.lighter',
                  borderRadius: 1,
                  border: (theme) => `1px solid ${theme.palette.error.light}`,
                  fontSize: '0.875rem',
                  whiteSpace: 'normal',
                  wordBreak: 'break-word',
                  overflowWrap: 'anywhere',
                }}
              >
                <Typography variant="subtitle2">Notes:</Typography>{' '}
                {notes || 'No additional information provided.'}
              </Typography>
            )}

            {showSubmitButton && (
              <Box>
                <Button
                  variant="contained"
                  onClick={handleSubmit}
                  disabled={disabled}
                  size="small"
                  sx={buttonStyles}
                >
                  {buttonText}
                </Button>
              </Box>
            )}
          </Box>
        </Box>
      </CardContent>
    </Card>
  );
};
