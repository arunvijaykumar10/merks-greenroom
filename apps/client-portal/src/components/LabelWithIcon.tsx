import type { TooltipProps } from '@mui/material';

import { Box, Tooltip } from '@mui/material';

import { Iconify } from './iconify';

interface LabelWithIconProps extends Omit<TooltipProps, 'children'> {
  label: string;
  showIcon: boolean;
}

export const LabelWithIcon = ({ label, showIcon, title, ...other }: LabelWithIconProps) => {
  const shouldShowTooltip = Boolean(title && showIcon);

  return (
    <Box
      sx={{
        display: 'inline-flex',
        flexWrap: 'wrap',
        alignItems: 'center',
        columnGap: 0.5,
        rowGap: 0.5,
        maxWidth: '100%',
        wordBreak: 'break-word',
      }}
    >
      {label}
      {shouldShowTooltip && (
        <Tooltip
          title={title}
          placement="top"
          arrow
          enterDelay={300}
          leaveDelay={0}
          {...other}
          slotProps={{
            popper: {
              sx: {
                zIndex: 9999,
              },
            },
            tooltip: {
              sx: {
                backgroundColor: 'grey.800',
                color: 'white',
                fontSize: '0.75rem',
                maxWidth: 300,
                padding: 1,
              },
            },
          }}
        >
          <Box
            component="span"
            sx={{
              display: 'inline-flex',
              alignItems: 'center',
              cursor: 'help',
            }}
          >
            <Iconify
              icon="solar:info-circle-bold"
              sx={{
                fontSize: 16,
                color: '#ffffff',
                bgcolor: 'info.main',
                borderRadius: '50%',
                cursor: 'help',
              }}
            />
          </Box>
        </Tooltip>
      )}
    </Box>
  );
};
