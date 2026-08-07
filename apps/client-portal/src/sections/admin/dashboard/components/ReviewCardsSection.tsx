import type { Company, TimelineStep } from 'src/pages/common/companies/types';

import { Stack } from '@mui/material';

import { ReviewStatusCard, BankAuthorizationCard, FilingAuthorizationCard } from './';

interface ReviewCardsSectionProps {
  reviewStatus: string;
  reviewNotes: string;
  isDisableSubmit: boolean;
  currentCompany: Company;
  onSubmitReview: () => Promise<void>;
  onCreateFilingAuth: () => Promise<string>;
  onCreateBankAuth: () => Promise<string>;
  onAuthorizationClose: () => Promise<void>;
  timelineSteps?: TimelineStep[];
}

export const ReviewCardsSection = ({
  reviewStatus,
  reviewNotes,
  isDisableSubmit,
  currentCompany,
  onSubmitReview,
  onCreateFilingAuth,
  onCreateBankAuth,
  onAuthorizationClose,
  timelineSteps,
}: ReviewCardsSectionProps) => {
  const authorizationsCompleted =
    currentCompany?.filing_authorized && currentCompany?.bank_authorized;

  const isReviewDisabled = isDisableSubmit || !authorizationsCompleted;

  const isTaxParametersCompleted = timelineSteps?.some(
    (step) => step.title === 'Review Tax Parameters' && step.status === 'completed'
  );

  const isLinkBankCompleted = timelineSteps?.some(
    (step) => step.title === 'Link Bank Account' && step.status === 'completed'
  );

  return (
    <Stack spacing={2}>
      <FilingAuthorizationCard
        status={reviewStatus}
        isCompleted={!!currentCompany?.filing_authorized}
        onStart={onCreateFilingAuth}
        onClose={onAuthorizationClose}
        isDependencyCompleted={isTaxParametersCompleted}
      />
      <BankAuthorizationCard
        status={reviewStatus}
        isCompleted={!!currentCompany?.bank_authorized}
        onStart={onCreateBankAuth}
        onClose={onAuthorizationClose}
        isDependencyCompleted={isLinkBankCompleted}
      />
      <ReviewStatusCard
        status={reviewStatus}
        notes={reviewNotes}
        onSubmit={onSubmitReview}
        disabled={isReviewDisabled}
      />
    </Stack>
  );
};
