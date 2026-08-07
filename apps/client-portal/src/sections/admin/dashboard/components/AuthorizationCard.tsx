import { useState, useCallback } from 'react';

import {
  Box,
  Card,
  Stack,
  Button,
  Dialog,
  Tooltip,
  Typography,
  IconButton,
  CardContent,
  DialogTitle,
  DialogContent,
} from '@mui/material';

import { Label } from 'src/components/label';
import { Iconify } from 'src/components/iconify';

import {
  handleAuthorizationStart,
  handleAuthorizationClose,
  getAuthorizationCardProps,
} from '../utils';

interface AuthorizationCardProps {
  title: string;
  icon: string;
  status: string;
  isCompleted: boolean;
  onStart: () => Promise<string>;
  onClose?: () => void;
  isDependencyCompleted?: boolean;
}

export const AuthorizationCard = ({
  title,
  icon,
  status,
  isCompleted,
  onStart,
  onClose,
  isDependencyCompleted,
}: AuthorizationCardProps) => {
  const [open, setOpen] = useState(false);
  const [url, setUrl] = useState('');
  const [loading, setLoading] = useState(false);

  const onStartHandler = useCallback(async () => {
    await handleAuthorizationStart(onStart, setLoading, setUrl, setOpen);
  }, [onStart]);

  const onCloseHandler = useCallback(() => {
    handleAuthorizationClose(setOpen, setUrl, onClose);
  }, [onClose]);

  const { borderColor, isDisabled, buttonText, description, color, labelText, tooltipMessage } =
    getAuthorizationCardProps(title, isCompleted, loading, status, isDependencyCompleted);

  return (
    <>
      <Card
        variant="outlined"
        sx={{
          minHeight: 100,
          borderLeft: `7px solid`,
          borderLeftColor: borderColor,
        }}
      >
        <CardContent>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 2.5 }}>
            <Box
              sx={{
                flex: 1,
                minHeight: 60,
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'center',
              }}
            >
              <Stack
                spacing={3}
                direction="row"
                sx={{ display: 'flex', justifyContent: 'left', alignItems: 'center', mb: 0.5 }}
              >
                <Typography variant="subtitle1" fontWeight="bold">
                  {title}
                </Typography>
                <Label color={color}>{labelText}</Label>
              </Stack>
              <Typography variant="body2" color="text.secondary" sx={{ mb: 2, lineHeight: 1.4 }}>
                {description}
              </Typography>

              <Box>
                <Tooltip title={tooltipMessage} arrow placement="top">
                  <span>
                    <Button
                      variant="outlined"
                      color={color}
                      onClick={onStartHandler}
                      disabled={isDisabled}
                    >
                      {buttonText}
                    </Button>
                  </span>
                </Tooltip>
              </Box>
            </Box>
          </Box>
        </CardContent>
      </Card>

      <Dialog open={open} onClose={onCloseHandler} maxWidth="lg" fullWidth>
        <DialogTitle>
          <Stack direction="row" sx={{ display: 'flex', justifyContent: 'flex-end' }}>
            <IconButton onClick={onCloseHandler}>
              <Iconify icon="carbon:close" />
            </IconButton>
          </Stack>
        </DialogTitle>
        <DialogContent sx={{ p: 0, height: '80vh', position: 'relative' }}>
          {url && (
            <iframe
              src={url}
              title={title}
              style={{ width: '100%', height: '100%', border: 'none' }}
            />
          )}
        </DialogContent>
      </Dialog>
    </>
  );
};
