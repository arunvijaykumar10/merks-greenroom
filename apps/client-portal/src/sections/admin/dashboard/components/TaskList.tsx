import type { TimelineStep } from 'src/pages/common/companies/types';

import _ from 'lodash';

import { Stack, Typography } from '@mui/material';

import { TaskForm } from './';
import { TaskCard } from './TaskCard';
import { TaskListContainer } from './TaskListContainer';
import { ReviewCardsSection } from './ReviewCardsSection';
import { NewCompanyRegistration } from './NewCompanyRegistration';

interface TaskListProps {
  tasks: TimelineStep[];
  completionProgress: number;
}

export const TaskList = ({ tasks, completionProgress }: TaskListProps) => (
  <TaskListContainer tasks={tasks}>
    {(props) => {
      const {
        selectedTask,
        reviewStatus,
        reviewNotes,
        isNewCompany,
        currentCompany,
        inviteResponse,
        getTaskProps,
        getTaskDisabledState,
        onTaskSelect,
        onTaskClose,
        onSkip,
        onSubmitReview,
        onCreateFilingAuth,
        onCreateBankAuth,
        onAuthorizationClose,
      } = props;
      if (isNewCompany) {
        return (
          <NewCompanyRegistration
            selectedTask={selectedTask}
            reviewStatus={reviewStatus}
            onTaskSelect={onTaskSelect}
            onTaskClose={onTaskClose}
          />
        );
      }

      if (!currentCompany || _.isString(currentCompany?.id)) return null;

      const selectedTaskData = tasks.find((t) => t.title === selectedTask);

      return (
        <>
          <Stack spacing={2}>
            <Typography variant="h5" gutterBottom>
              Tasks
            </Typography>

            {tasks.map((task) => {
              if (task.title === 'Send to Greenroom for Review') {
                return (
                  <div key={task.title}>
                    <ReviewCardsSection
                      reviewStatus={reviewStatus}
                      reviewNotes={reviewNotes}
                      isDisableSubmit={completionProgress < 100}
                      currentCompany={currentCompany}
                      onSubmitReview={onSubmitReview}
                      onCreateFilingAuth={onCreateFilingAuth}
                      onCreateBankAuth={onCreateBankAuth}
                      onAuthorizationClose={onAuthorizationClose}
                      timelineSteps={tasks}
                    />
                  </div>
                );
              }

              const taskProps = getTaskProps(task);
              const isDisabled = getTaskDisabledState(task, currentCompany);

              return (
                <TaskCard
                  key={task.title}
                  task={task}
                  taskProps={taskProps}
                  isDisabled={isDisabled}
                  inviteView={inviteResponse?.invite_view}
                  onTaskSelect={onTaskSelect}
                  onSkip={onSkip}
                />
              );
            })}
          </Stack>

          <TaskForm
            open={!!selectedTask}
            onClose={onTaskClose}
            title={selectedTask || ''}
            description={selectedTaskData?.description}
            isCompleted={selectedTaskData?.status === 'completed'}
            status={selectedTaskData?.status}
            reviewStatus={reviewStatus}
            isStageBeforeOnboarding={!selectedTaskData?.should_require_review}
          />
        </>
      );
    }}
  </TaskListContainer>
);
