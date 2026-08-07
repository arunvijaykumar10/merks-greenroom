import type { ButtonProps } from '@mui/material/Button';

import Button from '@mui/material/Button';

import { useAuthContext } from 'src/auth/hooks';

// ----------------------------------------------------------------------

type Props = ButtonProps & {
  onClose?: () => void;
};

export function SignOutButton({ onClose, sx, ...other }: Props) {
  const { logout } = useAuthContext();

  return (
    <Button fullWidth variant="soft" size="large" color="error" onClick={logout} sx={sx} {...other}>
      Logout
    </Button>
  );
}
