import { Box, Typography } from '@mui/material';

import { Image } from 'src/components/image';
import { Iconify } from 'src/components/iconify';

// ----------------------------------------------------------------------

export interface SignatureDisplayProps {
  title: string;
  signatureUrl?: string | null;
  color?: string;
  icon?: string;
}

export function SignatureDisplay({
  title,
  signatureUrl,
  color = 'primary',
  icon = 'solar:pen-bold',
}: Readonly<SignatureDisplayProps>) {
  return (
    <Box>
      <Typography variant="subtitle2" gutterBottom sx={{ fontWeight: 600 }}>
        {title}
      </Typography>
      {signatureUrl ? (
        <Box sx={{ px: 1, pt: 1 }}>
          <Image
            alt={title}
            src={signatureUrl}
            ratio="5/4"
            sx={{ borderRadius: 1.5, objectFit: 'contain' }}
          />
        </Box>
      ) : (
        <Box
          sx={{
            border: `2px dashed ${color}.200`,
            borderRadius: 2,
            p: 3,
            textAlign: 'center',
            color: 'text.secondary',
          }}
        >
          <Iconify icon={icon as any} width={32} sx={{ mb: 1, opacity: 0.5 }} />
          <Typography variant="body2">No signature uploaded</Typography>
        </Box>
      )}
    </Box>
  );
}

// ----------------------------------------------------------------------

export interface SignatureStatusConfig {
  signatureType?: string;
  signatureUrl?: string;
  secondarySignatureUrl?: string | null;
}

/**
 * Determines signature completion status
 */
export function getSignatureCompletionStatus(
  config: SignatureStatusConfig
): 'complete' | 'incomplete' {
  const { signatureType, signatureUrl, secondarySignatureUrl } = config;

  const isComplete =
    (signatureType === 'single' && signatureUrl) ||
    (signatureType === 'double' && signatureUrl && secondarySignatureUrl);

  return isComplete ? 'complete' : 'incomplete';
}

/**
 * Checks if signature type requires secondary signature
 */
export function requiresSecondarySignature(signatureType?: string): boolean {
  return signatureType === 'double';
}
