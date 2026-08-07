import type { NotificationPayload } from 'src/hooks/useNotificationCable';

import { useState, useEffect } from 'react';

import { Box, Card, Grid2, Stack, Button } from '@mui/material';

import { useRouter } from 'src/routes/hooks';

import { getStatusColor } from 'src/utils/company-status';

import { Iconify } from 'src/components/iconify';
import { SplashScreen } from 'src/components/loading-screen';
import { useCompanyStatusNotifications } from 'src/components/notification';

import { BankConfig } from './BankConfig';
import { UnionConfig } from './UnionConfig';
import { CompanyHeader } from './CompanyHeader';
import { ReviewActions } from './ReviewActions';
import { TaxParameters } from './TaxParameters';
import { SignaturesCard } from './SignaturesCard';
import { useReviewDetails } from './useReviewDetails';
import { ReviewStatusBanner } from './ReviewStatusBanner';

const CompanyDetailsView = () => {
  const {
    company,
    isLoading,
    status,
    currentAddress,
    refetchAll,
    onStartReview,
    reviewedAt,
    reviewedBy,
    handleApprove,
    handleReject,
    isSubmitting,
  } = useReviewDetails();
  const [reviewStatus, setReviewStatus] = useState(status);
  const statusColor = getStatusColor(reviewStatus || 'draft');
  const router = useRouter();

  useEffect(() => {
    setReviewStatus(status);
  }, [status, company?.updated_at]);

  useCompanyStatusNotifications((notification: NotificationPayload) => {
    const isRelevant = notification.company_id === company?.id && notification.status;
    if (isRelevant) {
      setReviewStatus(notification.status);
      refetchAll();
    }
  });

  // Override the review actions to immediately update status
  const handleApproveWithNotification = (notes: string) => {
    setReviewStatus('approved');
    handleApprove(notes);
  };

  const handleRejectWithNotification = (notes: string) => {
    setReviewStatus('changes_requested');
    handleReject(notes);
  };

  if (isLoading || !company) {
    return <SplashScreen />;
  }

  return (
    <Card sx={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
      <Stack sx={{ m: 5 }}>
        <Button
          startIcon={<Iconify icon="eva:arrow-ios-back-fill" />}
          color="inherit"
          onClick={() => router.back()}
          sx={{ alignSelf: 'flex-start' }}
        >
          Back
        </Button>

        <Box sx={{ flexShrink: 0, p: 3, pb: 0 }}>
          <CompanyHeader
            company={company}
            status={reviewStatus || 'draft'}
            address={currentAddress}
            onStartReview={onStartReview}
            isSubmitting={isSubmitting}
          />
        </Box>

        <Box
          sx={{
            flex: 1,
            overflowY: 'auto',
            p: 3,
            pt: 4,
          }}
        >
          <Grid2 container spacing={3}>
            <Grid2 size={{ xs: 12, sm: 3, md: 3 }}>
              <BankConfig bankConfig={company.bank_config} color={statusColor} />
            </Grid2>
            <Grid2 size={{ xs: 12, sm: 4.5, md: 4.5 }}>
              <UnionConfig unionConfigs={company.union_configs} color={statusColor} />
            </Grid2>
            <Grid2 size={{ xs: 12, sm: 4.5, md: 4.5 }}>
              <SignaturesCard company={company} color={statusColor} />
            </Grid2>
            <Grid2 size={{ xs: 12 }}>
              <TaxParameters company={company} />
            </Grid2>
            <Grid2 size={{ xs: 12 }}>
              {reviewStatus === 'in_review' && (
                <ReviewActions
                  onApprove={handleApproveWithNotification}
                  onReject={handleRejectWithNotification}
                  isSubmitting={isSubmitting}
                />
              )}
              {(reviewStatus === 'approved' || reviewStatus === 'changes_requested') && (
                <ReviewStatusBanner
                  status={reviewStatus}
                  reviewedAt={reviewedAt}
                  reviewerName={reviewedBy}
                />
              )}
            </Grid2>
          </Grid2>
        </Box>
      </Stack>
    </Card>
  );
};

export default CompanyDetailsView;
