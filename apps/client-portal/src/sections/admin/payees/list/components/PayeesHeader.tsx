import { useState } from 'react';
import { useNavigate } from 'react-router';

import {
  Box,
  Menu,
  Stack,
  Avatar,
  Button,
  MenuItem,
  Typography,
  ListItemIcon,
  ListItemText,
} from '@mui/material';

import { paths } from 'src/routes/paths';

import { Iconify } from 'src/components/iconify';

interface PayeesHeaderProps {
  isCompanyOnboarded: boolean;
  selectedCount: number;
  onExportPdf: () => void;
  havePayee: boolean;
}

const AddPayeeOption = ({
  label,
  disabled = false,
  onSelectCreateOpt,
}: {
  label: string;
  disabled?: boolean;
  onSelectCreateOpt: () => void;
}) => (
  <MenuItem
    onClick={onSelectCreateOpt}
    disabled={disabled}
    sx={{
      py: 1.2,
      px: 2,
      display: 'flex',
      alignItems: 'center',
      opacity: disabled ? 0.5 : 1,
      cursor: disabled ? 'not-allowed' : 'pointer',
      '&:hover': {
        bgcolor: disabled ? 'inherit' : 'action.hover',
      },
    }}
  >
    <ListItemIcon>
      <Iconify icon="solar:user-plus-bold" width={22} />
    </ListItemIcon>

    <ListItemText
      primary={label}
      slotProps={{
        primary: {
          fontSize: '0.9rem',
          fontWeight: 500,
        },
      }}
    />

    {/* Arrow */}
    {!disabled && (
      <Iconify
        icon="eva:arrow-ios-forward-fill"
        width={18}
        sx={{ ml: 'auto', color: 'text.secondary' }}
      />
    )}
  </MenuItem>
);

const AddPayeeButton = ({ onSelectCreateOpt }: { onSelectCreateOpt: (opt: string) => void }) => {
  const [anchorEl, setAnchorEl] = useState<null | HTMLElement>(null);
  const open = Boolean(anchorEl);

  const handleClick = (event: React.MouseEvent<HTMLButtonElement>) => {
    setAnchorEl(event.currentTarget);
  };

  const handleClose = () => {
    setAnchorEl(null);
  };

  const handleSelect = (opt: string) => {
    handleClose();
    onSelectCreateOpt(opt);
  };

  return (
    <>
      <Button
        variant="contained"
        size="large"
        startIcon={<Iconify icon="solar:add-circle-bold" />}
        onClick={handleClick}
        sx={{ width: { xs: '100%', sm: 'auto' } }}
      >
        Add Payee
      </Button>
      <Menu
        anchorEl={anchorEl}
        open={open}
        onClose={handleClose}
        slotProps={{
          paper: {
            elevation: 3,
            sx: {
              mt: 1,
              minWidth: 280,
              borderRadius: 2,
              overflow: 'hidden',
              border: '1px solid',
              borderColor: 'divider',
              boxShadow: '0 8px 24px rgba(0,0,0,0.12)',
            },
          },
        }}
        anchorOrigin={{
          vertical: 'bottom',
          horizontal: 'right',
        }}
        transformOrigin={{
          vertical: 'top',
          horizontal: 'right',
        }}
      >
        <AddPayeeOption
          label="Manually enter employee details"
          onSelectCreateOpt={() => handleSelect('create')}
        />

        <AddPayeeOption
          label="Invite worker to onboard themselves"
          onSelectCreateOpt={() => handleSelect('invite')}
          disabled
        />

        <AddPayeeOption
          label="Import New Hire Data"
          onSelectCreateOpt={() => handleSelect('import')}
          disabled
        />
      </Menu>
    </>
  );
};

export function PayeesHeader({
  isCompanyOnboarded,
  selectedCount,
  onExportPdf,
  havePayee,
}: Readonly<PayeesHeaderProps>) {
  const navigate = useNavigate();

  const canAddPayees = isCompanyOnboarded || havePayee;

  return (
    <Box sx={{ mb: 4 }}>
      <Stack
        direction={{ xs: 'column', sm: 'row' }}
        alignItems={{ xs: 'flex-start', sm: 'center' }}
        justifyContent="space-between"
        spacing={2}
        mb={3}
      >
        <Box>
          <Stack direction="row" alignItems="center" spacing={2}>
            <Avatar
              sx={{ bgcolor: 'primary.main', width: 48, height: 48, color: 'primary.contrastText' }}
            >
              <Iconify icon="solar:users-group-rounded-bold" width={24} />
            </Avatar>
            <Box>
              <Typography variant="h3" component="h1">
                Payees
              </Typography>
            </Box>
          </Stack>
        </Box>

        {canAddPayees && (
          <Stack
            direction={{ xs: 'column', sm: 'row' }}
            spacing={2}
            width={{ xs: '100%', sm: 'auto' }}
          >
            <Button
              variant="outlined"
              startIcon={<Iconify icon="solar:export-bold" />}
              onClick={onExportPdf}
              disabled={selectedCount === 0}
              sx={{ width: { xs: '100%', sm: 'auto' } }}
            >
              {selectedCount === 0 ? 'Export' : `Export (${selectedCount})`}
            </Button>
            <AddPayeeButton
              onSelectCreateOpt={(opt) => navigate(`${paths.company.payees}/${opt}`)}
            />
          </Stack>
        )}
      </Stack>
    </Box>
  );
}
