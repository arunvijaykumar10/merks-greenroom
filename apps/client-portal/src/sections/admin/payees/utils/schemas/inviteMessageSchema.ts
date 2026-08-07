import { z } from 'zod';

export const createInviteMessageSchema = () =>
  z
    .object({
      inviteMessage: z.string(),
      sendCopyToEmail: z.boolean().optional(),
    })
    .refine((data) => data.inviteMessage?.trim(), {
      message: 'Invite Message is required',
      path: ['inviteMessage'],
    });

export type InviteMessageFormData = z.infer<ReturnType<typeof createInviteMessageSchema>>;
