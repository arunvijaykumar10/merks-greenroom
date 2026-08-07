import type { Company, TimelineStep } from 'src/pages/common/companies/types';

import _ from 'lodash';
import { useMemo, useState, useEffect, useCallback } from 'react';

import { getApiErrorMessage } from 'src/utils/getApiErrorMessage';

import { useSelector } from 'src/redux/store';
import { selectCurrentCompanyId } from 'src/redux/slice/selectors';
import { useGetInviteQuery, useSkipTaskMutation } from 'src/pages/users/api';
import {
  useGetCompanyQuery,
  useGetTimelineQuery,
  useGetReviewStatusQuery,
  useSkipCostCodesMutation,
  useSubmitForReviewMutation,
  useCreateBankAuthorizationMutation,
  useCreateFilingAuthorizationMutation,
  useCheckAndUpdateCompanyStatusMutation,
} from 'src/pages/common/companies/api';

import { toast } from 'src/components/snackbar';
import { useCompanyStatusNotifications } from 'src/components/notification';

import { useAuthContext } from 'src/auth/hooks';

import { getTaskStatus, MAX_ADMIN_INVITES, getTaskDisabledState } from '../utils';

import type { TaskProps } from './TaskCard';

interface TaskListContainerProps {
  tasks: TimelineStep[];
  children: (props: {
    selectedTask: string | null;
    reviewStatus: string;
    reviewNotes: string;
    isNewCompany: boolean;
    currentCompany: Company | null;
    currentCompanyId: number;
    inviteResponse: any;
    getTaskProps: (task: TimelineStep) => TaskProps;
    getTaskDisabledState: (task: TimelineStep, companyData: Company) => boolean;
    onTaskSelect: (taskTitle: string) => void;
    onTaskClose: () => void;
    onSkip: (taskTitle: string) => Promise<void>;
    onSubmitReview: () => Promise<void>;
    onCreateFilingAuth: () => Promise<string>;
    onCreateBankAuth: () => Promise<string>;
    onAuthorizationClose: () => Promise<void>;
  }) => React.ReactNode;
}

export const TaskListContainer = ({ tasks, children }: TaskListContainerProps) => {
  const [selectedTask, setSelectedTask] = useState<string | null>(null);
  const [reviewStatus, setReviewStatus] = useState<string>('draft');
  const [reviewNotes, setReviewNotes] = useState<string>('');

  const { currentCompany } = useAuthContext();
  const currentCompanyId = useSelector(selectCurrentCompanyId);

  const [submitForReview] = useSubmitForReviewMutation();
  const [skipTask] = useSkipTaskMutation();
  const [skipCostCodes] = useSkipCostCodesMutation();
  const [createFilingAuth] = useCreateFilingAuthorizationMutation();
  const [createBankAuth] = useCreateBankAuthorizationMutation();
  const [checkAndUpdateStatus] = useCheckAndUpdateCompanyStatusMutation();

  const { data: inviteResponse, refetch: refetchInvite } = useGetInviteQuery();
  const { data: reviewData, refetch: refetchReviewStatus } = useGetReviewStatusQuery(
    currentCompanyId,
    {
      skip: !currentCompanyId || _.isString(currentCompanyId),
    }
  );
  const { data: timelineData, refetch: refetchTimeline } = useGetTimelineQuery(currentCompanyId, {
    skip: !currentCompanyId || _.isString(currentCompanyId),
  });
  const { refetch: refetchCompany } = useGetCompanyQuery(currentCompanyId, {
    skip: !currentCompanyId || _.isString(currentCompanyId),
  });

  const isNewCompany = useMemo(
    () => _.toString(currentCompany?.id) === 'add-new-company',
    [currentCompany]
  );

  const onSubmitReview = useCallback(async () => {
    try {
      await submitForReview(currentCompanyId).unwrap();
      refetchReviewStatus();
      refetchTimeline();
    } catch (error) {
      const errorMessage = getApiErrorMessage(error, 'Failed to submit for review.');
      toast.error(errorMessage);
    }
  }, [submitForReview, currentCompanyId, refetchReviewStatus, refetchTimeline]);

  const onSkip = useCallback(
    async (taskTitle: string) => {
      try {
        if (taskTitle === 'Customize Your Chart of Accounts') {
          await skipCostCodes(currentCompanyId).unwrap();
        } else if (taskTitle === 'Invite Other Payroll Admins') {
          await skipTask().unwrap();
        }
        refetchTimeline();
      } catch (error) {
        console.error('Failed to skip task:', error);
      }
    },
    [skipCostCodes, skipTask, currentCompanyId, refetchTimeline]
  );

  const onAuthorizationClose = useCallback(async () => {
    await checkAndUpdateStatus(currentCompanyId);
    refetchTimeline();
    refetchCompany();
  }, [checkAndUpdateStatus, currentCompanyId, refetchTimeline, refetchCompany]);

  const onTaskSelect = useCallback((taskTitle: string) => {
    setSelectedTask(taskTitle);
  }, []);

  const onTaskClose = useCallback(() => {
    setSelectedTask(null);
  }, []);

  const onCreateFilingAuth = useCallback(async () => {
    const result = await createFilingAuth({ companyId: currentCompanyId }).unwrap();
    return result.data.url;
  }, [createFilingAuth, currentCompanyId]);

  const onCreateBankAuth = useCallback(async () => {
    const result = await createBankAuth({ companyId: currentCompanyId }).unwrap();
    return result.data.url;
  }, [createBankAuth, currentCompanyId]);

  const getTaskProps = useCallback(
    (task: TimelineStep) => {
      const isSkipped = task.status === 'skipped';
      const isAdminsTask = task.title === 'Invite Other Payroll Admins';
      const totalInvites = inviteResponse?.total_invites_sent || 0;
      const maxInvites = MAX_ADMIN_INVITES;
      const reachedMaxMembers = isAdminsTask && totalInvites >= maxInvites;
      const status = getTaskStatus(task, isSkipped, isAdminsTask, totalInvites, maxInvites);
      const isCompleted = task.status === 'completed';

      return {
        isSkipped,
        isAdminsTask,
        totalInvites,
        maxInvites,
        reachedMaxMembers,
        status,
        isCompleted,
      };
    },
    [inviteResponse?.total_invites_sent]
  );

  const getTaskDisabledStateForTask = useCallback(
    (task: TimelineStep, companyData: Company) =>
      getTaskDisabledState(task, companyData, reviewStatus, timelineData?.steps),
    [reviewStatus, timelineData?.steps]
  );

  // Effects
  useEffect(() => {
    if (reviewData?.data?.review_status?.status) {
      setReviewStatus(reviewData.data.review_status.status);
    }
    if (reviewData?.data?.review_status?.notes) {
      setReviewNotes(reviewData.data.review_status.notes);
    }
  }, [reviewData]);

  useEffect(() => {
    if (inviteResponse?.total_invites_sent === MAX_ADMIN_INVITES) {
      refetchTimeline();
    }
  }, [inviteResponse?.total_invites_sent, refetchTimeline]);

  useEffect(() => {
    refetchInvite();
  }, [refetchInvite, currentCompanyId]);

  useCompanyStatusNotifications((notification) => {
    if (notification.company_id === currentCompanyId && notification.status) {
      setReviewStatus(notification.status);
      if (notification.review_notes) {
        setReviewNotes(notification.review_notes);
      }
      refetchReviewStatus();
      if (notification.status === 'approved') {
        refetchTimeline();
      }
    }
  });

  return (
    <>
      {children({
        selectedTask,
        reviewStatus,
        reviewNotes,
        isNewCompany,
        currentCompany: currentCompany as Company,
        currentCompanyId,
        inviteResponse,
        getTaskProps,
        getTaskDisabledState: getTaskDisabledStateForTask,
        onTaskSelect,
        onTaskClose,
        onSkip,
        onSubmitReview,
        onCreateFilingAuth,
        onCreateBankAuth,
        onAuthorizationClose,
      })}
    </>
  );
};
