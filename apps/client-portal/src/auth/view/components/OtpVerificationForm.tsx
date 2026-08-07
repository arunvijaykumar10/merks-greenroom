import { Stack } from '@mui/material';

import { RHFCode } from 'src/components/hook-form';

import { FormHead } from 'src/auth/components/form-head';

export interface OtpVerificationProps {
  email: string;
}

export const OtpVerificationForm = ({ email }: OtpVerificationProps) => (
  <Stack spacing={3}>
    <FormHead
      title="Please check your email!"
      description={`We've emailed a 6-digit confirmation code to ${email}. \nPlease enter the code in the box below to verify your email.`}
    />
    <RHFCode name="code" />
  </Stack>
);
