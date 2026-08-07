import { Stack, Typography, IconButton } from '@mui/material';

import { useDownloader } from 'src/hooks/useDownloader';

import { Iconify } from 'src/components/iconify';
import { RHFCheckbox } from 'src/components/hook-form';

export interface PolicyCheckboxProps {
  name: 'terms_and_conditions' | 'privacy_policy';
  label: string;
}

export const PolicyCheckbox = ({ name, label }: PolicyCheckboxProps) => {
  const { downloadUrl } = useDownloader();

  const handleDownload = () => {
    downloadUrl(`/assets/documents/${name}.pdf`, `${name}.pdf`);
  };

  return (
    <Stack
      direction="row"
      sx={{
        display: 'flex',
        width: '100%',
        justifyContent: 'space-between',
        alignItems: 'center',
      }}
    >
      <RHFCheckbox name={name} label={<Typography variant="body2">{label}</Typography>} />
      <IconButton onClick={handleDownload}>
        <Iconify icon="solar:download-bold" />
      </IconButton>
    </Stack>
  );
};
