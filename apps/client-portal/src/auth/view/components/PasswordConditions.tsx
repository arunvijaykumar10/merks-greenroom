import type { Theme, SxProps } from '@mui/material/styles';

import { useMemo } from 'react';
import { m } from 'framer-motion';

import { Box, Stack, Typography } from '@mui/material';

import { Iconify } from 'src/components/iconify';
import { varFade } from 'src/components/animate/variants';

interface PasswordConditionsProps {
  password?: string;
}

interface Condition {
  key: string;
  label: string;
  test: (password: string) => boolean;
}

const PASSWORD_CONDITIONS: Condition[] = [
  { key: 'length', label: 'At least 8 characters', test: (pwd) => pwd.length >= 8 },
  { key: 'lowercase', label: 'One lowercase letter', test: (pwd) => /[a-z]/.test(pwd) },
  { key: 'uppercase', label: 'One uppercase letter', test: (pwd) => /[A-Z]/.test(pwd) },
  { key: 'number', label: 'One number', test: (pwd) => /\d/.test(pwd) },
  { key: 'special', label: 'One special character', test: (pwd) => /[^A-Za-z\d\s]/.test(pwd) },
];

export const PasswordConditions = ({ password = '' }: PasswordConditionsProps) => {
  const conditions = useMemo(
    () =>
      PASSWORD_CONDITIONS.map((condition) => ({
        ...condition,
        met: password ? condition.test(password) : false,
      })),
    [password]
  );

  const showConditions = password && password.length > 0;

  if (!showConditions) return null;

  return (
    <Box
      component={m.div}
      variants={varFade('inUp', { distance: 20 })}
      initial="initial"
      animate="animate"
      exit="exit"
      sx={{
        backdropFilter: 'blur(10px)',
      }}
    >
      <Typography
        variant="subtitle2"
        sx={{
          color: 'primary.main',
          mb: 2,
          display: 'block',
          fontWeight: 600,
        }}
      >
        Password Requirements
      </Typography>

      <Stack spacing={1}>
        {conditions.map((condition) => (
          <ConditionItem key={condition.key} label={condition.label} met={condition.met} />
        ))}
      </Stack>
    </Box>
  );
};

interface ConditionItemProps {
  label: string;
  met: boolean;
}

const ConditionItem = ({ label, met }: ConditionItemProps) => {
  const iconSx: SxProps<Theme> = {
    width: 20,
    height: 20,
    color: met ? 'success.main' : 'error.main',
    transition: 'color 0.2s ease-in-out',
  };

  const textSx: SxProps<Theme> = {
    fontSize: 13,
    fontWeight: 500,
    color: met ? 'success.main' : 'text.secondary',
    transition: 'color 0.2s ease-in-out',
  };

  return (
    <Box
      component={m.div}
      animate={{
        scale: met ? [1, 1.02, 1] : 1,
        transition: { duration: 0.3 },
      }}
      sx={{ display: 'flex', alignItems: 'center', gap: 1 }}
    >
      <Box
        component={m.div}
        animate={{
          rotateY: met ? 180 : 0,
          transition: { duration: 0.5, ease: 'easeInOut' },
        }}
        sx={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          minWidth: 20,
          minHeight: 20,
          transformStyle: 'preserve-3d',
        }}
      >
        <Iconify
          icon={met ? 'solar:check-circle-bold' : 'solar:close-circle-bold'}
          sx={{ ...iconSx, flexShrink: 0, transform: met ? 'rotateY(180deg)' : 'rotateY(0deg)' }}
        />
      </Box>
      <Typography sx={textSx}>{label}</Typography>
    </Box>
  );
};
