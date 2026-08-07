import _ from 'lodash';
import { useCallback } from 'react';
import { useForm } from 'react-hook-form';
import { useSelector } from 'react-redux';
import { zodResolver } from '@hookform/resolvers/zod';

import { Card, Stack, Button, CardHeader, Typography, CardContent } from '@mui/material';

import { selectCurrentCompanyId } from 'src/redux/slice/selectors';
import { useGetPayeeQuery, useSendCustomMessageMutation } from 'src/pages/admin/payees/api';

import { toast } from 'src/components/snackbar';
import { Iconify } from 'src/components/iconify';
import { Form, RHFCheckbox, RHFTextField } from 'src/components/hook-form';

import {
  createInviteMessageSchema,
  type InviteMessageFormData,
} from 'src/sections/admin/payees/utils/schemas/inviteMessageSchema';

import { useAuthContext } from 'src/auth/hooks/use-auth-context';

interface PayeeInviteMessageSectionProps {
  payeeId: number;
}

export const PayeeInviteMessageSection = ({ payeeId }: PayeeInviteMessageSectionProps) => {
  const { user } = useAuthContext();
  const currentCompanyId = useSelector(selectCurrentCompanyId);
  const [sendCustomMessage, { isLoading: isSubmitting }] = useSendCustomMessageMutation();

  const { data: payeeData, isLoading } = useGetPayeeQuery(
    { company_id: currentCompanyId, payee_id: payeeId },
    { skip: !currentCompanyId || !payeeId }
  );

  const methods = useForm<InviteMessageFormData>({
    resolver: zodResolver(createInviteMessageSchema()),
    defaultValues: { inviteMessage: '', sendCopyToEmail: false },
    mode: 'onChange',
  });

  const { reset } = methods;

  const handleSend = useCallback(
    async (data: InviteMessageFormData) => {
      const { inviteMessage, sendCopyToEmail = false } = data;

      const attachments = _.chain(payeeData?.data?.payee?.onboarding_documents)
        .filter((doc) => !_.isNil(doc?.document_type))
        .map((doc) => (doc.document_type === 'custom' ? doc?.title : doc?.document_type))
        .compact()
        .value();

      const params = {
        company_id: currentCompanyId,
        payee_id: payeeId,
        message: inviteMessage || '',
        subject: "Regarding Greenroom's Onboarding process",
        attachments,
        ...(sendCopyToEmail && { cc_emails: [(user?.user?.email as string) || ''] }),
      };

      try {
        await sendCustomMessage(params).unwrap();
        reset();
      } catch {
        toast.error('Failed to send invite');
      }
    },
    [
      payeeData?.data?.payee?.onboarding_documents,
      payeeId,
      sendCustomMessage,
      user,
      reset,
      currentCompanyId,
    ]
  );

  return (
    <Form methods={methods} onSubmit={methods.handleSubmit(handleSend)}>
      <Card variant="outlined" sx={{ borderRadius: 2 }}>
        <CardHeader
          title="Invite Message"
          subheader="Send a personalized message along with the onboarding documents."
          slotProps={{
            title: { fontWeight: 700 },
          }}
        />

        <CardContent>
          <RHFTextField
            name="inviteMessage"
            fullWidth
            multiline
            minRows={3}
            label="Message"
            placeholder="Write your message..."
            variant="outlined"
          />

          <Stack
            direction="row"
            justifyContent="space-between"
            alignItems="center"
            sx={{ mt: 2, pt: 2 }}
          >
            <RHFCheckbox
              name="sendCopyToEmail"
              label={
                <Typography variant="body2" color="text.secondary">
                  Send a copy to my email
                </Typography>
              }
            />
            <Button
              type="submit"
              variant="contained"
              size="small"
              disabled={isLoading || isSubmitting}
              startIcon={<Iconify icon="custom:send-fill" />}
            >
              Send
            </Button>
          </Stack>
        </CardContent>
      </Card>
    </Form>
  );
};
