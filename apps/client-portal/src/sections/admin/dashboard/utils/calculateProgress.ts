import type { TimelineStep } from 'src/pages/common/companies/types';

import _ from 'lodash';

// Progress calculation helper
export const calculateProgress = (
  tasks?: TimelineStep[],
  filingAuthorized?: boolean,
  bankAuthorized?: boolean
): number => {
  if (!tasks) return 0;

  const reviewTasks = _.filter(
    tasks,
    (task) => task.title !== 'Send to Greenroom for Review' && !task.should_require_review
  );

  const totalTasks = reviewTasks.length + 2;
  const taskWeight = 100 / totalTasks;

  const taskProgress = reviewTasks.reduce((progress, task) => {
    if (task.status === 'completed' || task.status === 'skipped') {
      return progress + taskWeight;
    }
    if (task.status === 'partially_completed') {
      return progress + taskWeight / 2;
    }
    return progress;
  }, 0);

  const authProgress = (Number(filingAuthorized) + Number(bankAuthorized)) * taskWeight;

  return Math.round(taskProgress + authProgress);
};
