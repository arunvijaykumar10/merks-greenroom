import { useParams } from 'react-router';
import { useMemo, useState } from 'react';

import { useCompany } from 'src/hooks';
import { useGetReviewStatusQuery } from 'src/pages/common/companies/api';
import {
  useStartReviewMutation,
  useRejectCompanyMutation,
  useApproveCompanyMutation,
  useListCompaniesReviewQuery,
} from 'src/pages/super-admin/companies/api';

export const useReviewDetails = () => {
  const { id: companyId = '' } = useParams();

  const {
    company: companyDetails,
    refetchCompany,
    isLoading: isCompanyLoading,
  } = useCompany(Number(companyId));

  const {
    data: reviewCompaniesResponse,
    isLoading: isReviewCompaniesLoading,
    refetch: refetchReviewCompanies,
  } = useListCompaniesReviewQuery(undefined, {
    refetchOnMountOrArgChange: true,
  });

  const allCompanyReviews = useMemo(
    () => reviewCompaniesResponse?.data?.company_reviews || [],
    [reviewCompaniesResponse]
  );

  const { data: reviewResponse, refetch: refetchReviewStatus } = useGetReviewStatusQuery(
    Number(companyId)
  );

  const reviewStatus = useMemo(
    () => reviewResponse?.data?.review_status?.status || null,
    [reviewResponse]
  );

  const reviewedAt = useMemo(
    () => reviewResponse?.data?.review_status?.reviewed_at || null,
    [reviewResponse]
  );

  const reviewedBy = useMemo(
    () => reviewResponse?.data?.review_status?.reviewed_by || null,
    [reviewResponse]
  );

  const currentReviewCompany = useMemo(
    () =>
      allCompanyReviews.find(
        (review) =>
          String(review?.company?.id) === String(companyId) && review?.status === reviewStatus
      ),
    [allCompanyReviews, companyId, reviewStatus]
  );
  const reviewId = useMemo(() => currentReviewCompany?.id || null, [currentReviewCompany]);

  const [approveCompanyMutation] = useApproveCompanyMutation();
  const [rejectCompanyMutation] = useRejectCompanyMutation();
  const [startReview] = useStartReviewMutation();

  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleStartReview = async () => {
    if (companyId && reviewId) {
      setIsSubmitting(true);
      try {
        await startReview({ companyId: String(companyId), reviewId: String(reviewId) });
      } finally {
        setIsSubmitting(false);
      }
    }
  };

  const handleApprove = async (notes = '') => {
    if (reviewId && companyId) {
      setIsSubmitting(true);
      try {
        await approveCompanyMutation({
          reviewID: String(reviewId),
          review_notes: notes,
          companyId: String(companyId),
        });
      } finally {
        setIsSubmitting(false);
      }
    }
  };

  const handleReject = async (notes = '') => {
    if (reviewId && companyId) {
      setIsSubmitting(true);
      try {
        await rejectCompanyMutation({
          reviewID: String(reviewId),
          review_notes: notes,
          companyId: String(companyId),
        });
      } finally {
        setIsSubmitting(false);
      }
    }
  };

  const currentCompanyAddress = companyDetails?.addresses?.find(
    (address) => address?.active_until === null
  );

  const refetchAll = () => {
    refetchReviewStatus();
    refetchCompany();
    refetchReviewCompanies();
  };

  return {
    company: companyDetails,
    isLoading: isCompanyLoading || isReviewCompaniesLoading,
    isSubmitting,
    status: reviewStatus,
    reviewedAt,
    reviewedBy,
    handleApprove,
    handleReject,
    currentAddress: currentCompanyAddress,
    onStartReview: handleStartReview,
    refetchAll,
  };
};
