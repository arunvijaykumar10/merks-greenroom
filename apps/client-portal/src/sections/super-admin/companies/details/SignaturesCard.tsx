import type { Company } from 'src/pages/common/companies/types';

import _ from 'lodash';

import { Box, Card, Alert, Stack, CardHeader, Typography, CardContent } from '@mui/material';

import { Label } from 'src/components/label';
import { Iconify } from 'src/components/iconify';
import {
  SignatureDisplay,
  requiresSecondarySignature,
  getSignatureCompletionStatus,
} from 'src/components/shared/signature-display';

interface SignaturesCardProps {
  company: Company;
  color?: string;
}

export const SignaturesCard = ({ company, color = 'primary' }: SignaturesCardProps) => {
  const {
    signature_type: signatureType,
    signature_url: signatureUrl,
    secondary_signature_url: secondarySignatureUrl,
    payroll_config: {
      check_start_number: checkStartNumber,
      check_delivery_preference: liveCheckDeliveryPreference,
    } = {},
  } = company;
  const completionStatus = getSignatureCompletionStatus({
    signatureType,
    signatureUrl,
    secondarySignatureUrl,
  });

  return (
    <Card
      elevation={1}
      sx={{
        height: '100%',
        background: `linear-gradient(135deg, ${color}.50 0%, transparent 100%)`,
      }}
    >
      <CardHeader
        avatar={
          <Iconify
            icon="streamline-freehand:cash-payment-pen-signature"
            color={`${color}.main`}
            width={24}
          />
        }
        title={
          <Box display="flex" alignItems="center" gap={1} flexWrap="wrap">
            <Typography variant="h6" sx={{ fontWeight: 600, color: 'success.main' }}>
              Signature Check Configuration
            </Typography>
          </Box>
        }
        action={
          <>
            {completionStatus !== 'incomplete' && (
              <Label
                color="secondary"
                variant="soft"
                sx={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 0.51,
                  fontWeight: 600,
                  px: 1.5,
                  py: 0.5,
                  borderRadius: 1,
                  fontSize: '0.75rem',
                  textTransform: 'capitalize',
                }}
              >
                <Iconify icon="streamline-freehand:cash-payment-pen-signature" width={16} />
                Type: {_.startCase(signatureType)}
              </Label>
            )}
          </>
        }
      />
      <CardContent>
        {completionStatus === 'incomplete' && (
          <Alert
            severity="warning"
            sx={{
              mb: 2,
              bgcolor: `${color}.100`,
              border: 1,
              borderColor: `${color}.200`,
            }}
          >
            Signature Details not Configured
          </Alert>
        )}
        {completionStatus !== 'incomplete' && (
          <Stack spacing={{ xs: 1.5, sm: 2 }}>
            <SignatureDisplay title="Primary Signature" signatureUrl={signatureUrl} color={color} />
            {requiresSecondarySignature(signatureType) && (
              <SignatureDisplay
                title="Secondary Signature"
                signatureUrl={secondarySignatureUrl}
                color={color}
              />
            )}
            <Box>
              <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 600 }}>
                Check Number
              </Typography>
              <Typography variant="body1" sx={{ fontWeight: 500 }}>
                {checkStartNumber}
              </Typography>
            </Box>

            <Box>
              <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 600 }}>
                Live Check Delivery
              </Typography>
              <Typography variant="body1" sx={{ fontWeight: 500 }}>
                {liveCheckDeliveryPreference
                  ? 'Send directly to beneficiaries'
                  : "Send to employer's registered address"}
              </Typography>
            </Box>
          </Stack>
        )}
      </CardContent>
    </Card>
  );
};
