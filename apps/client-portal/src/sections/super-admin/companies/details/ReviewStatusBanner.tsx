import _ from 'lodash';
import dayjs from 'dayjs';
import { m } from 'framer-motion';

import { Box, Card, Chip, Divider, Typography, CardContent } from '@mui/material';

import { getStatusColor } from 'src/utils/company-status';

import { Iconify } from 'src/components/iconify';

const MotionCard = m(Card);

interface ReviewStatusBannerProps {
  status: string;
  reviewedAt?: string | null;
  notes?: string;
  reviewerName?: string | null;
}

export const ReviewStatusBanner = ({
  status,
  reviewedAt,
  notes,
  reviewerName,
}: ReviewStatusBannerProps) => {
  const color = getStatusColor(status);
  const chipColor = color === 'default' || color === 'secondary' ? 'primary' : color;

  const getIcon = () => {
    if (status === 'approved') return 'solar:check-circle-bold';
    if (status === 'changes_requested') return 'solar:close-circle-bold';
    return 'solar:clock-circle-bold';
  };

  const reviewedTime = reviewedAt ? dayjs(reviewedAt).format('DD MMM YYYY [at] hh:mm A') : null;

  const getStatusText = () => {
    if (status === 'approved' && reviewedAt) {
      return `Approved on ${reviewedTime} by ${reviewerName}`;
    }
    if (status === 'changes_requested' && reviewedAt) {
      return `Changes Requested on ${reviewedTime} by ${reviewerName}`;
    }

    if (status === 'approved') return 'Approved';
    if (status === 'changes_requested') return 'Rejected';
    return '';
  };
  return (
    <MotionCard
      elevation={0}
      sx={{
        borderRadius: 4,
        overflow: 'hidden',
        border: `2px solid`,
        borderColor: `${color}.main`,
        boxShadow: (theme) => {
          if (color === 'success') return `0 4px 16px ${theme.palette.success.main}10`;
          if (color === 'warning') return `0 4px 16px ${theme.palette.warning.main}10`;
          if (color === 'info') return `0 4px 16px ${theme.palette.info.main}10`;
          return `0 4px 16px ${theme.palette.grey[400]}10`;
        },
        position: 'relative',
        '&::before': {
          content: '""',
          position: 'absolute',
          top: 0,
          left: 0,
          right: 0,
          height: 6,
          background: (theme) => {
            if (color === 'success')
              return `linear-gradient(90deg, ${theme.palette.success.main}, ${theme.palette.success.dark})`;
            if (color === 'warning')
              return `linear-gradient(90deg, ${theme.palette.warning.main}, ${theme.palette.warning.dark})`;
            if (color === 'info')
              return `linear-gradient(90deg, ${theme.palette.info.main}, ${theme.palette.info.dark})`;
            return `linear-gradient(90deg, ${theme.palette.grey[500]}, ${theme.palette.grey[700]})`;
          },
        },
      }}
      initial={{ opacity: 0, scale: 0.95, y: 20 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      transition={{ duration: 0.5, ease: 'easeOut' }}
    >
      <CardContent sx={{ p: 3, pl: 4 }}>
        <Box display="flex" flexDirection="column" gap={2.5}>
          {/* Status Header */}
          <Box
            display="flex"
            alignItems="center"
            justifyContent="space-between"
            flexWrap="wrap"
            gap={2}
          >
            <Box display="flex" alignItems="center" gap={2.5}>
              <Box
                sx={{
                  p: 1,
                  borderRadius: 1.5,
                  bgcolor: `${color}.lighter`,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <Iconify icon={getIcon()} sx={{ color: `${color}.main` }} width={24} />
              </Box>
              <Box>
                <Typography variant="h6" sx={{ fontWeight: 600, color: 'text.primary', mb: 0.5 }}>
                  Company {_.startCase(status)}
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  Review process completed
                </Typography>
              </Box>
            </Box>

            <Chip label={_.startCase(status)} color={chipColor} variant="outlined" size="small" />
          </Box>

          {/* Review Details */}
          {(reviewedAt || reviewerName) && (
            <>
              <Divider />
              <Box display="flex" alignItems="center" gap={2} flexWrap="wrap">
                <Iconify icon="solar:user-id-bold" width={20} color="text.secondary" />
                <Typography variant="body1" color="text.primary" sx={{ fontWeight: 500 }}>
                  {getStatusText()}
                </Typography>
              </Box>
            </>
          )}

          {/* Notes Section */}
          {notes && (
            <>
              <Divider />
              <Box>
                <Typography
                  variant="subtitle2"
                  sx={{ mb: 1, fontWeight: 600, color: 'text.primary' }}
                >
                  📝 Review Notes:
                </Typography>
                <Typography
                  variant="body2"
                  color="text.secondary"
                  sx={{
                    fontStyle: 'italic',
                    lineHeight: 1.6,
                    p: 1.5,
                    backgroundColor: 'background.neutral',
                    borderRadius: 1,
                    borderLeft: '3px solid',
                    borderLeftColor: `${color}.main`,
                  }}
                >
                  &ldquo;{notes}&rdquo;
                </Typography>
              </Box>
            </>
          )}
        </Box>
      </CardContent>
    </MotionCard>
  );
};
