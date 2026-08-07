import type { RepresentativeType } from 'src/pages/admin/payees/types';

import { forwardRef, useImperativeHandle } from 'react';
import { useWatch, useFormContext } from 'react-hook-form';

import { Box, Stack, Tooltip, Typography, IconButton } from '@mui/material';

import { Iconify } from 'src/components/iconify';
import { RHFCheckbox } from 'src/components/hook-form';
import { PercentageField } from 'src/components/form-fields';

import type { TabSectionRef } from '../shared/types';

interface PayeeRepresentativeSectionProps {
  payeeId?: number;
  type: RepresentativeType;
  isRepresentativeDialog?: boolean;
  principalsPayeeId?: number;
  isEditing?: boolean;
  validationContext?: {
    hasOtherAgentWithCheckAuth?: boolean;
  };
}

export interface PayeeRepresentativeSectionRef extends TabSectionRef {
  submit: () => Promise<void>;
  validate: () => Promise<boolean>;
}

export const PayeeRepresentativeAuthorizedAndFeesSection = forwardRef<
  PayeeRepresentativeSectionRef,
  PayeeRepresentativeSectionProps
>(
  (
    {
      payeeId,
      principalsPayeeId,
      type,
      isRepresentativeDialog,
      isEditing = false,
      validationContext,
    },
    ref
  ) => {
    const { trigger, control } = useFormContext();

    const isAgent = type === 'agent';
    const hasCheckAuth = useWatch({ control, name: 'representative.has_check_auth' });
    const isAuthorized = useWatch({ control, name: 'representative.is_authorized' });
    const feeRehearsal = useWatch({ control, name: 'representative.fee_rehearsal' });
    const feePerformance = useWatch({ control, name: 'representative.fee_performance' });

    const hasOtherAgentWithCheckAuth = validationContext?.hasOtherAgentWithCheckAuth || false;

    useImperativeHandle(ref, () => ({
      validate: async () =>
        await trigger([
          'representative.is_authorized',
          'representative.fee_rehearsal',
          'representative.fee_performance',
          'representative.has_check_auth',
        ]),
      submit: async () => {},
      isEditing: () => isEditing,
    }));

    if (!isRepresentativeDialog) {
      return null;
    }

    const content = (
      <Stack spacing={3}>
        <Box>
          <Typography variant="subtitle1" fontWeight={600} sx={{ mb: 2 }}>
            Authorization
          </Typography>
          <Stack spacing={2}>
            {isEditing ? (
              <RHFCheckbox
                name="representative.is_authorized"
                label={`I confirm that this ${type === 'agent' ? 'Agent' : 'Manager'} is authorized to use Greenroom on the worker's behalf`}
                sx={{ '& .MuiFormControlLabel-label': { fontSize: '0.95rem' } }}
              />
            ) : (
              <Box>
                <Typography variant="body2" color="text.secondary">
                  Authorization Status
                </Typography>
                <Typography variant="body1">
                  {isAuthorized ? 'Authorized' : 'Not Authorized'}
                </Typography>
              </Box>
            )}

            {isAgent && !hasOtherAgentWithCheckAuth && (
              <Box display="flex" alignItems="flex-start" gap={1}>
                {isEditing ? (
                  <RHFCheckbox
                    name="representative.has_check_auth"
                    label="I have Received a Check Authorization form for this Agent"
                    sx={{ '& .MuiFormControlLabel-label': { fontSize: '0.95rem' } }}
                  />
                ) : (
                  <Box>
                    <Typography variant="body2" color="text.secondary">
                      Check Authorization
                    </Typography>
                    <Typography variant="body1">
                      {hasCheckAuth ? 'Received' : 'Not Received'}
                    </Typography>
                  </Box>
                )}
                {isEditing && (
                  <Tooltip
                    title={
                      <Typography variant="body2" sx={{ p: 0.5 }}>
                        Checking this box will remove the percentage. This will tell Greenroom to
                        pay all wages directly to the agency (100%).
                      </Typography>
                    }
                    placement="top-start"
                    arrow
                  >
                    <IconButton size="small" sx={{ p: 0 }}>
                      <Iconify
                        icon="solar:info-circle-bold"
                        sx={{
                          fontSize: 18,
                          color: 'info.main',
                          cursor: 'pointer',
                        }}
                      />
                    </IconButton>
                  </Tooltip>
                )}
              </Box>
            )}
          </Stack>
        </Box>

        {!hasCheckAuth && (
          <Box>
            <Typography variant="subtitle1" fontWeight={600} sx={{ mb: 2 }}>
              Fee Structure
            </Typography>
            <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
              {isEditing ? (
                <>
                  <PercentageField
                    name="representative.fee_rehearsal"
                    label="Rehearsal Fee (%) *"
                    fullWidth
                  />
                  <PercentageField
                    name="representative.fee_performance"
                    label="Performance Fee (%) *"
                    fullWidth
                  />
                </>
              ) : (
                <>
                  <Box sx={{ flex: 1 }}>
                    <Typography variant="body2" color="text.secondary">
                      Rehearsal Fee (%)
                    </Typography>
                    <Typography variant="body1">{feeRehearsal || '-'}</Typography>
                  </Box>
                  <Box sx={{ flex: 1 }}>
                    <Typography variant="body2" color="text.secondary">
                      Performance Fee (%)
                    </Typography>
                    <Typography variant="body1">{feePerformance || '-'}</Typography>
                  </Box>
                </>
              )}
            </Stack>
          </Box>
        )}
      </Stack>
    );

    return content;
  }
);

PayeeRepresentativeAuthorizedAndFeesSection.displayName = 'PayeeRepresentativeSection';
