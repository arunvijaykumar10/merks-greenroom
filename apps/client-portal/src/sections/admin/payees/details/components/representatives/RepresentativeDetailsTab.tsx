import type { RepresentativeType } from 'src/pages/admin/payees/types';

import { Box, Stack, Tooltip, Typography, IconButton } from '@mui/material';

import { Iconify } from 'src/components/iconify';
import { RHFCheckbox } from 'src/components/hook-form';
import { AddressSection, PrimaryContactSection } from 'src/components/form-sections';
import {
  NameField,
  FEINField,
  EmailField,
  PercentageField,
  DocumentUploadField,
} from 'src/components/form-fields';

interface RepresentativeDetailsTabProps {
  type: RepresentativeType;
  hasCheckAuth: boolean;
}

export const RepresentativeDetailsTab = ({ type, hasCheckAuth }: RepresentativeDetailsTabProps) => {
  const isAgent = type === 'agent';

  return (
    <Stack spacing={4}>
      <Box
        sx={{
          bgcolor: 'background.paper',
          p: 3,
          borderRadius: 2,
          border: 1,
          borderColor: 'divider',
        }}
      >
        <Typography variant="subtitle1" fontWeight={600} sx={{ mb: 2 }}>
          Basic Information
        </Typography>
        <Stack spacing={3}>
          <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
            <NameField name="representative.agency_name" label="Agency Name *" fullWidth />
            <FEINField name="representative.ein" label="EIN *" fullWidth />
          </Stack>
          <EmailField
            name="representative.email"
            label={`${type === 'agent' ? 'Agent' : 'Manager'} Email *`}
            fullWidth
            isPayeeEmailField
          />
        </Stack>
      </Box>

      <Box
        sx={{
          bgcolor: 'background.paper',
          p: 3,
          borderRadius: 2,
          border: 1,
          borderColor: 'divider',
        }}
      >
        <Typography variant="subtitle1" fontWeight={600} sx={{ mb: 2 }}>
          Address Information
        </Typography>
        <AddressSection prefix="representative.rep_address" isRequired />
      </Box>

      <Box
        sx={{
          bgcolor: 'background.paper',
          p: 3,
          borderRadius: 2,
          border: 1,
          borderColor: 'divider',
        }}
      >
        <PrimaryContactSection prefix="representative.primary_contact_attributes" />
      </Box>

      {!hasCheckAuth && (
        <Box
          sx={{
            bgcolor: 'background.paper',
            p: 3,
            borderRadius: 2,
            border: 1,
            borderColor: 'divider',
          }}
        >
          <Typography variant="subtitle1" fontWeight={600} sx={{ mb: 2 }}>
            Fee Structure
          </Typography>
          <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
            <PercentageField
              name="representative.fee_rehearsal"
              label="Rehearsal Fee (%) *"
              fullWidth
              disabled={!!hasCheckAuth}
            />
            <PercentageField
              name="representative.fee_performance"
              label="Performance Fee (%) *"
              fullWidth
              disabled={!!hasCheckAuth}
            />
          </Stack>
        </Box>
      )}

      <Box
        sx={{
          bgcolor: 'background.paper',
          p: 3,
          borderRadius: 2,
          border: 1,
          borderColor: 'divider',
        }}
      >
        <Typography variant="subtitle1" fontWeight={600} sx={{ mb: 2 }}>
          W-9 Document Upload
        </Typography>
        <DocumentUploadField
          name="representative.w9_doc"
          label="Upload W-9 Form"
          accept=".pdf,.jpg,.jpeg,.png,.doc,.docx,.heic,.heif,.webp"
          maxSize={10}
          infoMessage="Upload the completed W-9 form for this representative"
        />
      </Box>

      <Box
        sx={{
          bgcolor: 'background.paper',
          p: 3,
          borderRadius: 2,
          border: 1,
          borderColor: 'divider',
        }}
      >
        <Typography variant="subtitle1" fontWeight={600} sx={{ mb: 2 }}>
          Authorization
        </Typography>
        <Stack spacing={2}>
          <RHFCheckbox
            name="representative.is_authorized"
            label={`I confirm that this ${type === 'agent' ? 'Agent' : 'Manager'} is authorized to use Greenroom on the worker's behalf`}
            sx={{ '& .MuiFormControlLabel-label': { fontSize: '0.95rem' } }}
          />

          {isAgent && (
            <Box display="flex" alignItems="flex-start" gap={1}>
              <RHFCheckbox
                name="representative.has_check_auth"
                label="I have Received a Check Authorization form for this Agent"
                sx={{ '& .MuiFormControlLabel-label': { fontSize: '0.95rem' } }}
              />
              <Tooltip
                title={
                  <Typography variant="body2" sx={{ p: 0.5 }}>
                    Checking this box will remove the percentage. This will tell Greenroom to pay
                    all wages directly to the agency (100%).
                  </Typography>
                }
                placement="top-start"
                arrow
              >
                <IconButton size="small" sx={{ p: 0 }}>
                  <Iconify
                    icon="eva:info-outline"
                    sx={{
                      fontSize: 18,
                      color: 'info.main',
                      cursor: 'pointer',
                    }}
                  />
                </IconButton>
              </Tooltip>
            </Box>
          )}
        </Stack>
      </Box>
    </Stack>
  );
};
