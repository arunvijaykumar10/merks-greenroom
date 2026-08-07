import type { Payee } from 'src/pages/admin/payees/types';

import _ from 'lodash';
import { useNavigate } from 'react-router';
import { useMemo, useCallback } from 'react';

import { alpha } from '@mui/material/styles';
import {
  Box,
  Stack,
  Avatar,
  Tooltip,
  TableRow,
  Checkbox,
  TableCell,
  Typography,
} from '@mui/material';

import { paths } from 'src/routes/paths';

import { Label } from 'src/components/label';
import { Iconify } from 'src/components/iconify';

import { OnboardingStatusChip } from '../../components';

interface PayeeTableRowProps {
  payee: Payee;
  isSelected: boolean;
  onSelect: (payeeId: string) => void;
}

export function PayeeTableRow({ payee, isSelected, onSelect }: Readonly<PayeeTableRowProps>) {
  const navigate = useNavigate();

  const fullName =
    payee.name ||
    `${payee.user_profile?.first_name || ''} ${payee.user_profile?.last_name || ''}`.trim();

  const isPayeeAcknowledged = useMemo(() => {
    const unionTransitionAcknowledgedState = payee.union_transition_acknowledgment?.acknowledged;
    return payee.union_transition_acknowledgment === null ||
      payee.union_transition_acknowledgment === undefined
      ? true
      : unionTransitionAcknowledgedState?.union &&
          unionTransitionAcknowledgedState?.pay_rate &&
          unionTransitionAcknowledgedState?.increment;
  }, [payee.union_transition_acknowledgment]);

  const payeeUnionConfig = useMemo(
    () => payee.engagement?.union_config,
    [payee.engagement?.union_config]
  );

  const getUnionStatus = useCallback(() => {
    if (payee?.payee_type === 'vendor' || payee?.payee_type === 'contractor' || !payeeUnionConfig)
      return '-';
    if (payeeUnionConfig?.is_union_member) return 'Union';
    return 'Non-Union';
  }, [payee?.payee_type, payeeUnionConfig]);

  return (
    <TableRow
      sx={{
        '&:hover': {
          bgcolor: (theme) => alpha(theme.palette.primary.main, 0.04),
        },
      }}
    >
      <TableCell padding="checkbox">
        <Checkbox
          checked={isSelected}
          onChange={() => payee.id && onSelect(payee.id.toString())}
          onClick={(e) => e.stopPropagation()}
        />
      </TableCell>
      <TableCell
        onClick={() => payee.id && navigate(`${paths.company.payees}/${payee.id}`)}
        sx={{ cursor: 'pointer', minWidth: { xs: 200, sm: 250, md: 300 } }}
      >
        <Stack direction="row" alignItems="center" spacing={2}>
          <Avatar
            sx={{
              width: 40,
              height: 40,
              bgcolor: 'primary.main',
              color: 'primary.contrastText',
              fontSize: '0.875rem',
              fontWeight: 600,
            }}
          >
            {_.toUpper(fullName[0])}
          </Avatar>
          <Box sx={{ minWidth: 0, flex: 1 }}>
            <Stack
              direction={{ xs: 'column', sm: 'row' }}
              alignItems={{ xs: 'flex-start', sm: 'center' }}
              spacing={{ xs: 0.5, sm: 1 }}
              sx={{ mb: 0.5 }}
            >
              <Stack direction="row" alignItems="center" spacing={0.5}>
                <Typography
                  variant="subtitle2"
                  fontWeight={600}
                  sx={{
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                    whiteSpace: 'nowrap',
                    maxWidth: { xs: '100%', sm: '150px', md: '200px' },
                  }}
                >
                  {fullName}
                </Typography>
                {!isPayeeAcknowledged && (
                  <Tooltip title="Payee union was not acknowledged" arrow>
                    <Box sx={{ display: 'flex', alignItems: 'center' }}>
                      <Iconify
                        icon="solar:danger-triangle-bold"
                        sx={{ color: 'warning.main', width: 16, height: 16 }}
                      />
                    </Box>
                  </Tooltip>
                )}
                {payee.engagement?.child_trust && (
                  <Tooltip title="Has Child Trust" arrow>
                    <Box
                      sx={{
                        display: 'flex',
                        alignItems: 'center',
                        p: 0.2,
                        border: 1.5,
                        borderStyle: 'dashed',
                        borderRadius: '50%',
                        borderColor: 'info.main',
                      }}
                    >
                      <Iconify
                        icon="icon-park-solid:baby-feet"
                        sx={{ color: 'info.main', width: 16, height: 16 }}
                      />
                    </Box>
                  </Tooltip>
                )}
              </Stack>
              {payee.is_rep && (
                <Label color="info" sx={{ flexShrink: 0 }}>
                  Rep
                </Label>
              )}
            </Stack>
            <Typography
              variant="caption"
              color="text.secondary"
              sx={{
                overflow: 'hidden',
                textOverflow: 'ellipsis',
                whiteSpace: 'nowrap',
                display: 'block',
              }}
            >
              {payee.email || payee.user_profile?.email || '-'}
            </Typography>
          </Box>
        </Stack>
      </TableCell>
      <TableCell sx={{ display: { xs: 'table-cell', sm: 'table-cell', md: 'table-cell' } }}>
        <Typography variant="body2" sx={{ textTransform: 'capitalize' }}>
          {getUnionStatus()}
        </Typography>
      </TableCell>
      <TableCell sx={{ display: { xs: 'none', sm: 'table-cell', md: 'table-cell' } }}>
        <Typography variant="body2" textTransform="capitalize">
          {payee.job_title?.name || payee.payee_type}
        </Typography>
      </TableCell>
      <TableCell sx={{ display: { xs: 'none', sm: 'table-cell', md: 'table-cell' } }}>
        <Typography variant="body2">{payeeUnionConfig?.department || '-'}</Typography>
      </TableCell>
      <TableCell sx={{ display: { xs: 'none', sm: 'none', md: 'table-cell' } }}>
        <OnboardingStatusChip
          onboarded={payee?.onboarded}
          onboardingStatusDetails={payee?.onboarding_status_details}
        />
      </TableCell>
      <TableCell sx={{ display: { xs: 'none', sm: 'none', md: 'table-cell' } }}>
        <Typography variant="body2">
          {payee.job_start_date ? new Date(payee.job_start_date).toLocaleDateString('en-US') : '-'}
        </Typography>
      </TableCell>
      <TableCell sx={{ display: { xs: 'none', sm: 'none', md: 'table-cell' } }}>-</TableCell>
    </TableRow>
  );
}
