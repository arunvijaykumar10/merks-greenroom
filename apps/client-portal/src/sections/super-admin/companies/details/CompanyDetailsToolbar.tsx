import { Stack, Button } from '@mui/material';

import { useRouter } from 'src/routes/hooks';

import { Iconify } from 'src/components/iconify';

type CompanydetailstoolbarProps = Readonly<{
  status: string;
  onStartReview: () => void;
}>;

export function CompanyDetailsToolbar({ status, onStartReview }: CompanydetailstoolbarProps) {
  const router = useRouter();

  return (
    <Stack direction="row" alignItems="center" spacing={1} flex={1}>
      <Button
        startIcon={<Iconify icon="solar:pen-bold" />}
        color="inherit"
        onClick={() => router.back()}
        sx={{ alignSelf: 'flex-start' }}
      >
        Back
      </Button>
    </Stack>
  );
}
