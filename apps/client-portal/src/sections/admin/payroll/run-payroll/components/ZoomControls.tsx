import { Box, Button, Tooltip, Typography, IconButton, ButtonGroup } from '@mui/material';

import { Iconify } from 'src/components/iconify';

interface ZoomControlsProps {
  zoomLevel: number;
  zoomPercentage: number;
  onZoomIn: () => void;
  onZoomOut: () => void;
  onResetZoom: () => void;
  isMinZoom: boolean;
  isMaxZoom: boolean;
  position?: 'top-right' | 'top-left' | 'bottom-right' | 'bottom-left';
}

const getPositionStyles = (position: string) => {
  switch (position) {
    case 'top-left':
      return { top: 16, left: 16 };
    case 'bottom-right':
      return { bottom: 16, right: 16 };
    case 'bottom-left':
      return { bottom: 16, left: 16 };
    default:
      return { top: 16, right: 16 };
  }
};

export const ZoomControls = ({
  zoomLevel,
  zoomPercentage,
  onZoomIn,
  onZoomOut,
  onResetZoom,
  isMinZoom,
  isMaxZoom,
  position = 'top-right',
}: ZoomControlsProps) => (
  <Box
    sx={{
      position: 'fixed',
      zIndex: 1000,
      ...getPositionStyles(position),
      display: 'flex',
      alignItems: 'center',
      gap: 1,
      bgcolor: 'background.paper',
      borderRadius: 2,
      boxShadow: 3,
      p: 1,
    }}
  >
    <ButtonGroup size="small" variant="outlined">
      <Tooltip title="Zoom Out (Ctrl/Cmd + -)">
        <span>
          <IconButton onClick={onZoomOut} disabled={isMinZoom} size="small">
            <Iconify icon="eva:minus-outline" width={16} />
          </IconButton>
        </span>
      </Tooltip>

      <Tooltip title="Reset Zoom (Ctrl/Cmd + 0)">
        <Button onClick={onResetZoom} sx={{ minWidth: 60 }}>
          <Typography variant="caption" fontWeight={600}>
            {zoomPercentage}%
          </Typography>
        </Button>
      </Tooltip>

      <Tooltip title="Zoom In (Ctrl/Cmd + +)">
        <span>
          <IconButton onClick={onZoomIn} disabled={isMaxZoom} size="small">
            <Iconify icon="eva:plus-outline" width={16} />
          </IconButton>
        </span>
      </Tooltip>
    </ButtonGroup>
  </Box>
);
