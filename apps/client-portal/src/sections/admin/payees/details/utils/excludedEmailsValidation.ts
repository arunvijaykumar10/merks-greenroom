import type { ExcludedEmailsList } from 'src/pages/common/types';

import _ from 'lodash';
import { z } from 'zod';

export interface AddExcludedEmailsValidationProps {
  email?: string | null;
  ctx: z.RefinementCtx;
  emailPath: string[];
  excludedMails?: ExcludedEmailsList;
  isSelectedProfile?: boolean;
  isRepresentative?: boolean;
  currentPayeeEmail?: string;
}

export const addExcludedEmailsValidation = ({
  email,
  ctx,
  emailPath,
  excludedMails,
  isSelectedProfile = false,
  isRepresentative = false,
  currentPayeeEmail = '',
}: AddExcludedEmailsValidationProps) => {
  if (
    !isSelectedProfile &&
    excludedMails &&
    !_.every(_.values(excludedMails), _.isEmpty) &&
    email
  ) {
    const adminMails = excludedMails.admins;
    const superAdminMails = excludedMails.super_admins;
    const payeesEmails = isRepresentative
      ? excludedMails.current_company_payees_exclude_reps
      : excludedMails.current_company_payees;
    const primaryContactMails = excludedMails.current_company_primary_contact_mail;

    if (_.includes(adminMails, email)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: emailPath,
        message: 'This email is already associated with a company admin account.',
      });
    }

    if (_.includes(superAdminMails, email)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: emailPath,
        message: 'This email is already associated with a Greenroom admin account.',
      });
    }

    if (_.includes(payeesEmails, email) && currentPayeeEmail !== email) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: emailPath,
        message: 'This email is already associated with a payee of this company.',
      });
    }

    if (_.includes(primaryContactMails, email)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: emailPath,
        message: 'This email is already associated with a primary contact of this company.',
      });
    }
  }
};
