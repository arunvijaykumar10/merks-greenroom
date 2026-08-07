import { createApi } from '@reduxjs/toolkit/query/react';

import { apiBaseQuery } from 'src/redux/apiBaseQuery';
import companies_api from 'src/pages/common/companies/api';

import type { CompanyReviewsResponse } from './types';

const COMPANIES_TAG = 'COMPANIES';

const api = createApi({
  reducerPath: 'reviewAPi',
  baseQuery: apiBaseQuery(),
  tagTypes: [COMPANIES_TAG],
  endpoints: (builder) => ({
    listCompaniesReview: builder.query<CompanyReviewsResponse, void>({
      query: () => '/company_reviews',
      providesTags: [COMPANIES_TAG],
    }),
    approveCompany: builder.mutation<
      void,
      { companyId: string; review_notes: string; reviewID: string }
    >({
      query: ({ review_notes, reviewID }) => ({
        url: `/company_reviews/${reviewID}/status/approve`,
        method: 'PATCH',
        body: { review_notes },
      }),
      invalidatesTags: (_result, _error, { companyId }) => [
        COMPANIES_TAG,
        { type: COMPANIES_TAG, id: companyId },
      ],
      async onQueryStarted(args, { dispatch, queryFulfilled }) {
        try {
          await queryFulfilled;
          dispatch(api.util.invalidateTags([COMPANIES_TAG]));
          dispatch(
            companies_api.util.invalidateTags([
              'COMPANIES',
              'REVIEW_STATUS',
              { type: 'COMPANIES', id: args.companyId },
            ])
          );
        } catch (error) {
          console.error('Error during enquiry invalidation:', error);
        }
      },
    }),
    rejectCompany: builder.mutation<
      void,
      { companyId: string; review_notes: string; reviewID: string }
    >({
      query: ({ review_notes, reviewID }) => ({
        url: `/company_reviews/${reviewID}/status/changes`,
        method: 'PATCH',
        body: { review_notes },
      }),
      invalidatesTags: (_result, _error, { companyId }) => [
        COMPANIES_TAG,
        { type: COMPANIES_TAG, id: companyId },
      ],
      async onQueryStarted(args, { dispatch, queryFulfilled }) {
        try {
          await queryFulfilled;
          dispatch(api.util.invalidateTags([COMPANIES_TAG]));
          dispatch(
            companies_api.util.invalidateTags([
              'COMPANIES',
              'REVIEW_STATUS',
              { type: 'COMPANIES', id: args.companyId },
            ])
          );
        } catch (error) {
          console.error('Error during enquiry invalidation:', error);
        }
      },
    }),
    startReview: builder.mutation<void, { companyId: string; reviewId: string }>({
      query: ({ reviewId }) => ({
        url: `/company_reviews/${reviewId}/status/start`,
        method: 'PATCH',
      }),
      invalidatesTags: (_result, _error, { companyId }) => [
        COMPANIES_TAG,
        { type: COMPANIES_TAG, id: companyId },
      ],
      async onQueryStarted(args, { dispatch, queryFulfilled }) {
        try {
          await queryFulfilled;
          dispatch(api.util.invalidateTags([COMPANIES_TAG]));
          dispatch(
            companies_api.util.invalidateTags([
              'COMPANIES',
              'REVIEW_STATUS',
              { type: 'COMPANIES', id: args.companyId },
            ])
          );
        } catch (error) {
          console.error('Error during enquiry invalidation:', error);
        }
      },
    }),
  }),
});

export const {
  useApproveCompanyMutation,
  useRejectCompanyMutation,
  useListCompaniesReviewQuery,
  useStartReviewMutation,
} = api;

export default api;
