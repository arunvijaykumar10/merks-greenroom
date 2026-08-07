import type { TimelineStep } from 'src/pages/common/companies/types';

import _ from 'lodash';

import { MAX_ADMIN_INVITES } from './constants';

export const getTaskSkippedStatus = (taskTitle: string, timelineSteps?: TimelineStep[]) => {
  if (!timelineSteps) return false;

  const stageKeyMap = _.keyBy(['Customize Your Chart of Accounts', 'Invite Other Payroll Admins']);

  if (!_.has(stageKeyMap, taskTitle)) return false;

  return _.some(timelineSteps, { title: taskTitle, status: 'skipped' });
};

export const getTaskStatus = (
  task: TimelineStep,
  isSkipped: boolean,
  isAdminsTask: boolean,
  totalInvites: number,
  maxInvites: number = MAX_ADMIN_INVITES
) => {
  if (isSkipped) return 'skipped';

  if (isAdminsTask) {
    if (totalInvites >= maxInvites) return 'completed';
    if (totalInvites > 0) return 'invite-admin';
    return 'not_started';
  }

  return task.status;
};

export const getLabelText = (
  isAdminsTask: boolean,
  isSkipped: boolean,
  status: string,
  totalInvites: number,
  maxInvites: number,
  inviteAdmin?: string
) => {
  if (!isAdminsTask) return _.startCase(status);

  if (isSkipped) return 'Skipped';
  if (status === 'not_started') return 'Not Started';
  if (status === 'completed') return 'Completed';
  if (status === 'invite-admin') return `Invited ${totalInvites} out of ${maxInvites}`;

  return inviteAdmin || '0/9';
};

export const getButtonText = (isCompleted: boolean, status: string, isOnboardingStep: boolean) => {
  if (isCompleted) return isOnboardingStep ? 'Completed' : 'View Form';
  if (status === 'partially_completed') return 'Complete';
  if (status === 'invite-admin') return 'Invite';
  return 'Start';
};
