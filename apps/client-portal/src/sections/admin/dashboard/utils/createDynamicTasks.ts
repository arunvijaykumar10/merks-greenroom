import type { TimelineStep } from 'src/pages/common/companies/types';

import _ from 'lodash';

export const createDynamicTasks = (timelineSteps?: TimelineStep[]): TimelineStep[] => {
  if (!timelineSteps) return [];

  const [noReviewSteps, reviewRequiredSteps] = _.partition(
    timelineSteps,
    (step) => !step.should_require_review
  );

  const reviewTask = {
    title: 'Send to Greenroom for Review',
    description: '',
    status: 'not_started' as const,
    should_require_review: false,
    completed_at: null,
    skipped_at: null,
    started_at: null,
  };

  return [...noReviewSteps, reviewTask, ...reviewRequiredSteps];
};
