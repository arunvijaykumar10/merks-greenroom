import { useCallback } from 'react';

import { Box, Tooltip, Typography, IconButton } from '@mui/material';

import { Iconify } from 'src/components/iconify';

interface TaskFormHeaderProps {
  title: string;
  description?: string;
  showEditButton: boolean;
  onEdit: () => void;
  onClose: () => void;
  disabled?: boolean;
}

export const TaskFormHeader = ({
  title,
  description,
  showEditButton,
  onEdit,
  onClose,
  disabled = false,
}: TaskFormHeaderProps) => {
  const handleEdit = useCallback(() => {
    onEdit();
  }, [onEdit]);

  const handleClose = useCallback(() => {
    onClose();
  }, [onClose]);

  return (
    <Box sx={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', mb: 2 }}>
      <Box sx={{ flex: 1, pr: 1 }}>
        <Typography variant="h4">{title}</Typography>
        {description && (
          <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
            {description}
          </Typography>
        )}
      </Box>
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5, flexShrink: 0 }}>
        {showEditButton && (
          <Tooltip title="Edit">
            <IconButton onClick={handleEdit} disabled={disabled}>
              <Iconify icon="solar:pen-bold" width={20} height={20} />
            </IconButton>
          </Tooltip>
        )}
        <IconButton
          aria-label="close"
          onClick={handleClose}
          disabled={disabled}
          sx={{
            fontWeight: 'bold',
            '&:hover': { color: 'red' },
          }}
        >
          <Iconify icon="carbon:close" width={26} height={26} />
        </IconButton>
      </Box>
    </Box>
  );
};
