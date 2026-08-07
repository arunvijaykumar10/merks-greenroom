import { Box, Avatar, TableCell, Typography } from '@mui/material';

interface ExpandableNameCellProps {
  name: string;
  subtitle?: string;
  avatar?: string;
}

export const ExpandableNameCell = ({ name, subtitle, avatar }: ExpandableNameCellProps) => (
  <TableCell>
    <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, minWidth: 300 }}>
      <Avatar
        src={avatar}
        sx={{
          width: 40,
          height: 40,
          bgcolor: avatar ? 'transparent' : 'primary.main',
          color: 'white',
          fontSize: '1rem',
          fontWeight: 600,
          border: '2px solid',
          borderColor: 'primary.main',
          boxShadow: 1,
          cursor: 'pointer',
          transition: 'all 0.2s ease-in-out',
          '&:hover': {
            boxShadow: 3,
            transform: 'scale(1.05)',
          },
        }}
      >
        {name?.charAt(0).toUpperCase()}
      </Avatar>
      <Box>
        <Typography variant="body2" fontWeight={600}>
          {name}
        </Typography>
        {subtitle && (
          <Typography variant="caption" color="text.secondary">
            {subtitle}
          </Typography>
        )}
      </Box>
    </Box>
  </TableCell>
);
