import { Box } from '@mui/material';
import { alpha } from '@mui/material/styles';

import { Iconify } from 'src/components/iconify';

interface CustomStepIconProps {
  active?: boolean;
  completed?: boolean;
  index: number;
  width?: number;
  height?: number;
}

export const CustomStepIcon = ({
  active,
  completed,
  index,
  width,
  height,
}: Readonly<CustomStepIconProps>) => {
  const getBgColor = () => {
    if (completed) return 'success.main';
    if (active) return 'primary.main';
    return 'grey.300';
  };

  return (
    <Box
      sx={{
        width: width || { xs: 28, sm: 32 },
        height: height || { xs: 28, sm: 32 },
        borderRadius: '50%',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        bgcolor: getBgColor(),
        color: 'white',
        fontSize: { xs: '0.75rem', sm: '0.875rem' },
        fontWeight: 600,
        transition: 'all 0.2s ease-in-out',
        flexShrink: 0,
        ...(active && {
          boxShadow: (theme) => `0 0 0 4px ${alpha(theme.palette.primary.main, 0.16)}`,
        }),
      }}
    >
      {completed ? <Iconify icon="eva:checkmark-fill" width={16} /> : index + 1}
    </Box>
  );
};
