import type {
  ExistingUserProfile,
  ExistingPayeesResponse,
  ExcludedEmailsResponse,
  ExistingBusinessProfile,
} from 'src/pages/common/types';

import _ from 'lodash';
import { createApi } from '@reduxjs/toolkit/query/react';

import { store } from 'src/redux/store';
import common_api from 'src/pages/common/api';
import { apiBaseQuery } from 'src/redux/apiBaseQuery';
import companies_api from 'src/pages/common/companies/api';

import type {
  OnboardingDocs,
  GetPayeeResponse,
  ListPayeesResponse,
  CreatePayeeResponse,
  UpdatePayeeResponse,
  CreatePersonRequest,
  UpdatePersonRequest,
  PayeeMutationResponse,
  CreateBusinessRequest,
  UpdateBusinessRequest,
  PayeeEngagementResponse,
  CreatePayeePayRateRequest,
  UpdatePayeePayRateRequest,
  UpdateEmpTaxProfileRequest,
  PayeeRepresentativeResponse,
  CreatePayeeAdjustmentRequest,
  UpdatePayeeAdjustmentRequest,
  CreatePayeeEngagementsRequest,
  GetPayeeRepresentativeRequest,
  CreatePayeeUnionConfigsRequest,
  UpdatePayeeUnionConfigsRequest,
  CreatePayeeRepresenativesRequest,
  UpdatePayeeRepresenativesRequest,
  CreatePayeeOnboardingDocsRequest,
  UpdatePayeeOnboardingDocsRequest,
  ListPayeeRepresentativesResponse,
  AcknowledgeUnionTransitionRequest,
  UpdateVenContLoanTaxProfileRequest,
  AcknowledgeUnionTransitionResponse,
  CreatePayeeChildTrustConfigsRequest,
  UpdatePayeeChildTrustConfigsRequest,
  DeletePayeeChildTrustConfigsRequest,
  UnionTransitionAcknowledgmentsResponse,
  UpdatePayeeChildTrustConfigsBankRequest,
} from './types';

const PAYEES_TAG = 'PAYEES' as const;
const PAYEE_REPRESENTATIVES_TAG = 'PAYEE_REPRESENTATIVES' as const;

const invalidatePayeeTags = () => [PAYEES_TAG];
const invalidatePayeeTagsWithId = (payee_id: number) => [
  { type: PAYEES_TAG, id: payee_id },
  PAYEES_TAG,
];

const api = createApi({
  reducerPath: 'payees_api',
  baseQuery: apiBaseQuery(),
  tagTypes: [PAYEES_TAG, PAYEE_REPRESENTATIVES_TAG],
  endpoints: (builder) => ({
    // PAYEE LISTING & SEARCH
    listPayees: builder.query<
      ListPayeesResponse,
      {
        company_id: number;
        page?: number;
        limit?: number;
        search?: string;
        payee_type?: string;
        onboarded?: string;
      }
    >({
      query: ({ company_id, ...params }) => ({
        url: `/companies/${company_id}/payees`,
        method: 'GET',
        params,
      }),
      providesTags: [PAYEES_TAG],
      async onQueryStarted({ company_id }, { dispatch, queryFulfilled }) {
        try {
          const { data } = await queryFulfilled;
          const companyResult = store.getState().app.company;

          if (!companyResult.onboarded && data?.payees?.some((payee) => payee.onboarded)) {
            dispatch(companies_api.util.invalidateTags([{ type: 'COMPANIES', id: company_id }]));
          }
        } catch {
          return;
        }
      },
    }),
    getExistingPayees: builder.query<ExistingPayeesResponse, void>({
      query: () => ({
        url: '/existing_payees',
        method: 'GET',
      }),
      providesTags: [PAYEES_TAG],
    }),
    getExistingRepresentatives: builder.query<ExistingPayeesResponse, void>({
      query: () => ({
        url: '/existing_payees/representatives',
        method: 'GET',
      }),
      providesTags: [PAYEES_TAG],
    }),
    fetchProfile: builder.query<
      { status: string; data: ExistingUserProfile | ExistingBusinessProfile },
      { id: number; is_user: boolean }
    >({
      query: ({ id, is_user }) => ({
        url: '/existing_payees/profile/fetch',
        method: 'GET',
        params: { id, is_user },
      }),
      providesTags: [PAYEES_TAG],
    }),
    listExcludedMails: builder.query<ExcludedEmailsResponse, void>({
      query: () => ({
        url: '/existing_payees/email/black_listed',
        method: 'GET',
      }),
      providesTags: [PAYEES_TAG],
    }),
    updateBusinessProfile: builder.mutation<
      { status: string; data: ExistingBusinessProfile },
      { id: number; business_profile: { company_name: string; fein: string } }
    >({
      query: ({ id, business_profile }) => ({
        url: `/existing_payees/${id}`,
        method: 'PATCH',
        body: { business_profile },
      }),
      invalidatesTags: [PAYEES_TAG],
    }),

    // PAYEE CRUD OPERATIONS
    getPayee: builder.query<GetPayeeResponse, { company_id: number; payee_id: number }>({
      query: ({ company_id, payee_id }) => ({
        url: `/companies/${company_id}/payees/${payee_id}`,
        method: 'GET',
      }),
      providesTags: (_result, _error, { payee_id }) => [{ type: PAYEES_TAG, id: payee_id }],
    }),
    createPayee: builder.mutation<CreatePayeeResponse, CreatePersonRequest | CreateBusinessRequest>(
      {
        query: ({ company_id, ...body }) => ({
          url: `/companies/${company_id}/payees`,
          method: 'POST',
          body,
        }),
        invalidatesTags: invalidatePayeeTags,
      }
    ),
    updatePayee: builder.mutation<UpdatePayeeResponse, UpdatePersonRequest | UpdateBusinessRequest>(
      {
        query: ({ company_id, payee_id, ...body }) => ({
          url: `/companies/${company_id}/payees/${payee_id}`,
          method: 'PATCH',
          body,
        }),
        invalidatesTags: (_result, _error, { payee_id }) => invalidatePayeeTagsWithId(payee_id),
      }
    ),
    updatePayeeWorkLocation: builder.mutation<
      UpdatePayeeResponse,
      { workLocationId: number; payee_id: number; payee: any }
    >({
      query: ({ workLocationId, payee_id, payee }) => ({
        url: `/work_locations/${workLocationId}/payees/${payee_id}`,
        method: 'PATCH',
        body: { payee },
      }),
      invalidatesTags: (_result, _error, { payee_id }) => [
        ...invalidatePayeeTagsWithId(payee_id),
        PAYEES_TAG,
      ],
    }),

    // PAYEE ENGAGEMENT MANAGEMENT
    getPayeeEngagement: builder.query<
      PayeeEngagementResponse,
      { company_id: number; payee_id: number }
    >({
      query: ({ company_id, payee_id }) => ({
        url: `/companies/${company_id}/payees/${payee_id}/internal_payee_engagement`,
        method: 'GET',
      }),
      providesTags: [PAYEES_TAG],
    }),
    createPayeeEngagements: builder.mutation<PayeeMutationResponse, CreatePayeeEngagementsRequest>({
      query: ({ company_id, payee_id, ...body }) => ({
        url: `/companies/${company_id}/payees/${payee_id}/internal_payee_engagement`,
        method: 'POST',
        body,
      }),
      invalidatesTags: (_result, _error, { payee_id }) => invalidatePayeeTagsWithId(payee_id),
    }),
    updatePayeeEngagement: builder.mutation<
      PayeeMutationResponse,
      {
        company_id: number;
        payee_id: number;
        engagement_id: number;
        internal_payee_engagement: any;
      }
    >({
      query: ({ company_id, payee_id, engagement_id, internal_payee_engagement }) => ({
        url: `/companies/${company_id}/payees/${payee_id}/internal_payee_engagement`,
        method: 'PATCH',
        body: { id: engagement_id, internal_payee_engagement },
      }),
      invalidatesTags: (_result, _error, { payee_id }) => invalidatePayeeTagsWithId(payee_id),
    }),
    deletePayeeEngagement: builder.mutation<
      PayeeMutationResponse,
      { company_id: number; payee_id: number }
    >({
      query: ({ company_id, payee_id }) => ({
        url: `/companies/${company_id}/payees/${payee_id}/internal_payee_engagement`,
        method: 'DELETE',
      }),
      invalidatesTags: (_result, _error, { payee_id }) => invalidatePayeeTagsWithId(payee_id),
    }),

    // UNION CONFIGURATION MANAGEMENT
    createPayeeUnionConfigs: builder.mutation<
      PayeeMutationResponse,
      CreatePayeeUnionConfigsRequest
    >({
      query: ({ company_id, payee_id, ...body }) => ({
        url: `/companies/${company_id}/payees/${payee_id}/union_configs`,
        method: 'POST',
        body,
      }),
      invalidatesTags: (_result, _error, { payee_id }) => invalidatePayeeTagsWithId(payee_id),
      async onQueryStarted(arg, { dispatch, queryFulfilled }) {
        if (arg.payee_union_config?.job_title) {
          try {
            await queryFulfilled;
            dispatch(common_api.util.invalidateTags(['EMPLOYEE_ROLES']));
          } catch (error) {
            console.error('Error invalidating employee roles:', error);
          }
        }
      },
    }),
    updatePayeeUnionConfigs: builder.mutation<
      PayeeMutationResponse,
      UpdatePayeeUnionConfigsRequest
    >({
      query: ({ company_id, payee_id, union_config_id, ...body }) => ({
        url: `/companies/${company_id}/payees/${payee_id}/union_configs/${union_config_id}`,
        method: 'PATCH',
        body,
      }),
      invalidatesTags: (_result, _error, { payee_id }) => invalidatePayeeTagsWithId(payee_id),
      async onQueryStarted(arg, { dispatch, queryFulfilled }) {
        if (arg.payee_union_config?.job_title) {
          try {
            await queryFulfilled;
            dispatch(common_api.util.invalidateTags(['EMPLOYEE_ROLES']));
          } catch (error) {
            console.error('Error invalidating employee roles:', error);
          }
        }
      },
    }),
    deletePayeeUnionConfigs: builder.mutation<
      PayeeMutationResponse,
      { company_id: number; payee_id: number; union_config_id: number }
    >({
      query: ({ company_id, payee_id, union_config_id }) => ({
        url: `/companies/${company_id}/payees/${payee_id}/union_configs/${union_config_id}`,
        method: 'DELETE',
      }),
      invalidatesTags: (_result, _error, { payee_id }) => invalidatePayeeTagsWithId(payee_id),
    }),

    // REPRESENTATIVE MANAGEMENT
    createPayeeRepresenatives: builder.mutation<
      PayeeMutationResponse,
      CreatePayeeRepresenativesRequest
    >({
      query: ({ company_id, payee_id, ...body }) => ({
        url: `/companies/${company_id}/payees/${payee_id}/representatives`,
        method: 'POST',
        body,
      }),
      invalidatesTags: (_result, _error, { payee_id }) => [
        ...invalidatePayeeTagsWithId(payee_id),
        PAYEE_REPRESENTATIVES_TAG,
      ],
    }),
    updatePayeeRepresenatives: builder.mutation<
      PayeeMutationResponse,
      UpdatePayeeRepresenativesRequest
    >({
      query: ({ company_id, payee_id, representative_id, ...body }) => ({
        url: `/companies/${company_id}/payees/${payee_id}/representatives/${representative_id}`,
        method: 'PATCH',
        body,
      }),
      invalidatesTags: (_result, _error, { payee_id, representative_id }) => [
        ...invalidatePayeeTagsWithId(payee_id),
        { type: PAYEE_REPRESENTATIVES_TAG, id: representative_id },
        PAYEE_REPRESENTATIVES_TAG,
      ],
    }),
    deletePayeeRepresentatives: builder.mutation<
      PayeeMutationResponse,
      { company_id: number; payee_id: number; representative_id: number }
    >({
      query: ({ company_id, payee_id, representative_id }) => ({
        url: `/companies/${company_id}/payees/${payee_id}/representatives/${representative_id}`,
        method: 'DELETE',
      }),
      invalidatesTags: (_result, _error, { payee_id, representative_id }) => [
        ...invalidatePayeeTagsWithId(payee_id),
        { type: PAYEE_REPRESENTATIVES_TAG, id: representative_id },
        PAYEE_REPRESENTATIVES_TAG,
      ],
    }),
    listPayeeRepresentatives: builder.query<
      ListPayeeRepresentativesResponse,
      { company_id: number; payee_id: number }
    >({
      query: ({ company_id, payee_id }) => ({
        url: `/companies/${company_id}/payees/${payee_id}/representatives`,
        method: 'GET',
      }),
      providesTags: [PAYEE_REPRESENTATIVES_TAG],
    }),
    getPayeeRepresentative: builder.query<
      PayeeRepresentativeResponse,
      GetPayeeRepresentativeRequest
    >({
      query: ({ company_id, payee_id, representative_id }) => ({
        url: `/companies/${company_id}/payees/${payee_id}/representatives/${representative_id}`,
        method: 'GET',
      }),
      providesTags: (_result, _error, { payee_id, representative_id }) => [
        { type: PAYEES_TAG, id: payee_id },
        { type: PAYEE_REPRESENTATIVES_TAG, id: representative_id },
      ],
    }),

    // CHILD TRUST CONFIGURATION
    createPayeeChildTrustConfigs: builder.mutation<
      PayeeMutationResponse,
      CreatePayeeChildTrustConfigsRequest
    >({
      query: ({ company_id, payee_id, ...body }) => ({
        url: `/companies/${company_id}/payees/${payee_id}/child_trust_configs`,
        method: 'POST',
        body,
      }),
      invalidatesTags: (_result, _error, { payee_id }) => invalidatePayeeTagsWithId(payee_id),
    }),
    updatePayeeChildTrustConfigs: builder.mutation<
      PayeeMutationResponse,
      UpdatePayeeChildTrustConfigsRequest
    >({
      query: ({ company_id, payee_id, child_trust_id, ...body }) => ({
        url: `/companies/${company_id}/payees/${payee_id}/child_trust_configs/${child_trust_id}`,
        method: 'PATCH',
        body,
      }),
      invalidatesTags: (_result, _error, { payee_id }) => invalidatePayeeTagsWithId(payee_id),
    }),
    deletePayeeChildTrustConfigs: builder.mutation<
      PayeeMutationResponse,
      DeletePayeeChildTrustConfigsRequest
    >({
      query: ({ company_id, payee_id, child_trust_id }) => ({
        url: `/companies/${company_id}/payees/${payee_id}/child_trust_configs/${child_trust_id}`,
        method: 'DELETE',
      }),
      invalidatesTags: (_result, _error, { payee_id }) => invalidatePayeeTagsWithId(payee_id),
    }),
    updatePayeeChildTrustConfigsBank: builder.mutation<
      PayeeMutationResponse,
      UpdatePayeeChildTrustConfigsBankRequest
    >({
      query: ({ company_id, payee_id, child_trust_id, ...body }) => ({
        url: `/companies/${company_id}/payees/${_.toNumber(payee_id)}/child_trust_configs/${_.toNumber(child_trust_id)}/payment_config`,
        method: 'PATCH',
        body,
      }),
      invalidatesTags: (_result, _error, { payee_id }) =>
        payee_id ? invalidatePayeeTagsWithId(payee_id) : [],
    }),

    // PAY RATES & ADJUSTMENTS
    createPayeePayrates: builder.mutation<PayeeMutationResponse, CreatePayeePayRateRequest>({
      query: ({ company_id, payee_id, ...body }) => ({
        url: `/companies/${company_id}/payees/${payee_id}/pay_rates`,
        method: 'POST',
        body,
      }),
      invalidatesTags: (_result, _error, { payee_id }) => invalidatePayeeTagsWithId(payee_id),
    }),
    updatePayeePayrates: builder.mutation<PayeeMutationResponse, UpdatePayeePayRateRequest>({
      query: ({ company_id, payee_id, pay_rate_id, ...body }) => ({
        url: `/companies/${company_id}/payees/${payee_id}/pay_rates/${pay_rate_id}`,
        method: 'PATCH',
        body,
      }),
      invalidatesTags: invalidatePayeeTags,
    }),
    deletePayeePayrates: builder.mutation<
      PayeeMutationResponse,
      { company_id: number; payee_id: number; pay_rate_id: number }
    >({
      query: ({ company_id, payee_id, pay_rate_id }) => ({
        url: `/companies/${company_id}/payees/${payee_id}/pay_rates/${pay_rate_id}`,
        method: 'DELETE',
      }),
      invalidatesTags: invalidatePayeeTags,
    }),
    createPayeeAdjustments: builder.mutation<PayeeMutationResponse, CreatePayeeAdjustmentRequest>({
      query: ({ company_id, payee_id, ...body }) => ({
        url: `/companies/${company_id}/payees/${payee_id}/adjustments`,
        method: 'POST',
        body,
      }),
      invalidatesTags: invalidatePayeeTags,
    }),
    updatePayeeAdjustments: builder.mutation<PayeeMutationResponse, UpdatePayeeAdjustmentRequest>({
      query: ({ company_id, payee_id, adjustment_id: adjustmentId, adjustment }) => ({
        url: `/companies/${company_id}/payees/${payee_id}/adjustments/${adjustmentId}`,
        method: 'PATCH',
        body: adjustment,
      }),
      invalidatesTags: invalidatePayeeTags,
    }),
    deletePayeeAdjustments: builder.mutation<
      PayeeMutationResponse,
      { company_id: number; payee_id: number; adjustmentId: number }
    >({
      query: ({ company_id, payee_id, adjustmentId }) => ({
        url: `/companies/${company_id}/payees/${payee_id}/adjustments/${adjustmentId}`,
        method: 'DELETE',
      }),
      invalidatesTags: invalidatePayeeTags,
    }),

    // DOCUMENT MANAGEMENT
    getPayeeDocuments: builder.query<OnboardingDocs[], { company_id: number; payee_id: number }>({
      query: ({ company_id, payee_id }) => ({
        url: `/companies/${company_id}/payees/${payee_id}/documents`,
        method: 'GET',
      }),
      providesTags: (_result, _error, { payee_id }) => [
        { type: PAYEES_TAG, id: `${payee_id}_documents` },
        { type: PAYEES_TAG, id: payee_id },
      ],
    }),
    createPayeeOnboardingDocs: builder.mutation<
      PayeeMutationResponse,
      CreatePayeeOnboardingDocsRequest
    >({
      query: ({ company_id, payee_id, ...body }) => ({
        url: `/companies/${company_id}/payees/${payee_id}/documents`,
        method: 'POST',
        body,
      }),
      invalidatesTags: (_result, _error, { payee_id }) => [
        ...invalidatePayeeTagsWithId(payee_id),
        { type: PAYEES_TAG, id: `${payee_id}_documents` },
      ],
    }),
    updatePayeeOnboardingDocs: builder.mutation<
      PayeeMutationResponse,
      UpdatePayeeOnboardingDocsRequest
    >({
      query: ({ company_id, payee_id, document_id, ...body }) => ({
        url: `/companies/${company_id}/payees/${payee_id}/documents/${document_id}`,
        method: 'PATCH',
        body: body.document,
      }),
      invalidatesTags: (_result, _error, { payee_id }) => [
        ...invalidatePayeeTagsWithId(payee_id),
        { type: PAYEES_TAG, id: `${payee_id}_documents` },
      ],
    }),
    deletePayeeOnboardingDoc: builder.mutation<
      PayeeMutationResponse,
      { company_id: number; payee_id: number; document_id: number }
    >({
      query: ({ company_id, payee_id, document_id }) => ({
        url: `/companies/${company_id}/payees/${payee_id}/documents/${document_id}`,
        method: 'DELETE',
      }),
      invalidatesTags: (_result, _error, { payee_id }) => [
        ...invalidatePayeeTagsWithId(payee_id),
        { type: PAYEES_TAG, id: `${payee_id}_documents` },
      ],
    }),

    // TAX PROFILE MANAGEMENT
    createEmpTaxProfile: builder.mutation<PayeeMutationResponse, UpdateEmpTaxProfileRequest>({
      query: ({ payee_id, ...body }) => ({
        url: `/payees/${payee_id}/tax_profile`,
        method: 'POST',
        body,
      }),
      invalidatesTags: invalidatePayeeTags,
    }),
    createPayeeTaxProfiles: builder.mutation<
      PayeeMutationResponse,
      { taxProfileId: number; taxFormData: { name: string; value: string }[] }
    >({
      query: ({ taxProfileId, taxFormData }) => ({
        url: `/tax_profiles/${taxProfileId}`,
        method: 'PATCH',
        body: {
          tax_profile: {
            form_data: taxFormData,
          },
        },
      }),
      invalidatesTags: invalidatePayeeTags,
    }),
    createVenContLoanTaxProfile: builder.mutation<
      PayeeMutationResponse,
      UpdateVenContLoanTaxProfileRequest
    >({
      query: ({ payee_id, ...body }) => ({
        url: `/payees/${payee_id}/tax_profile`,
        method: 'POST',
        body,
      }),
      invalidatesTags: invalidatePayeeTags,
    }),
    updateEmpTaxProfile: builder.mutation<PayeeMutationResponse, UpdateEmpTaxProfileRequest>({
      query: ({ payee_id, ...body }) => ({
        url: `/payees/${payee_id}/tax_profile`,
        method: 'PATCH',
        body,
      }),
      invalidatesTags: invalidatePayeeTags,
    }),
    updateVenContLoanTaxProfile: builder.mutation<
      PayeeMutationResponse,
      UpdateVenContLoanTaxProfileRequest
    >({
      query: ({ payee_id, ...body }) => ({
        url: `/payees/${payee_id}/tax_profile`,
        method: 'PATCH',
        body,
      }),
      invalidatesTags: invalidatePayeeTags,
    }),

    // PAYMENT CONFIGURATION
    createPayeePaymentConfig: builder.mutation({
      query: ({ company_id, payee_id, ...body }) => ({
        url: `/companies/${company_id}/payees/${payee_id}/payment_config`,
        method: 'POST',
        body,
      }),
      invalidatesTags: invalidatePayeeTags,
    }),
    updatePayeePaymentConfig: builder.mutation({
      query: ({ company_id, payee_id, ...body }) => ({
        url: `/companies/${company_id}/payees/${payee_id}/payment_config`,
        method: 'PATCH',
        body,
      }),
      invalidatesTags: invalidatePayeeTags,
    }),

    // COMMUNICATION & EXPORT
    sendSelfOnboardingAlert: builder.mutation<
      PayeeMutationResponse,
      { company_id: number; payee_id: number }
    >({
      query: ({ company_id, payee_id }) => ({
        url: `/companies/${company_id}/payees/${payee_id}/alerts/onboarding`,
        method: 'POST',
      }),
      invalidatesTags: invalidatePayeeTags,
    }),
    sendManualOnboardingComplete: builder.mutation<
      PayeeMutationResponse,
      { company_id: number; payee_id: number }
    >({
      query: ({ company_id, payee_id }) => ({
        url: `/companies/${company_id}/payees/${payee_id}/onboarding/complete`,
        method: 'POST',
      }),
      invalidatesTags: invalidatePayeeTags,
    }),
    sendCustomMessage: builder.mutation<
      PayeeMutationResponse,
      {
        company_id: number;
        payee_id: number;
        message: string;
        subject: string;
        cc_emails?: string[];
      }
    >({
      query: ({ company_id, payee_id, ...body }) => ({
        url: `/companies/${company_id}/payees/${payee_id}/messages`,
        method: 'POST',
        body,
      }),
      invalidatesTags: invalidatePayeeTags,
    }),

    exportPayeesPdf: builder.mutation<Blob, { payee_ids: string[] }>({
      query: (body) => ({
        url: `/pdf/payees/export`,
        method: 'POST',
        body,
        responseHandler: (response: Response) => response.blob(),
      }),
    }),

    // UNION ACKNOWLEDGEMENT
    getUnionTransitionAcknowledgments: builder.query<
      UnionTransitionAcknowledgmentsResponse,
      number
    >({
      query: (companyId) => ({
        url: `/companies/${companyId}/union_transition_acknowledgments`,
        method: 'GET',
      }),
    }),
    acknowledgeUnionTransition: builder.mutation<
      AcknowledgeUnionTransitionResponse,
      AcknowledgeUnionTransitionRequest
    >({
      query: ({ companyId, acknowledgmentId, acknowledgment_type }) => ({
        url: `/companies/${companyId}/union_transition_acknowledgments/${acknowledgmentId}/acknowledge`,
        method: 'PATCH',
        body: { acknowledgment_type },
      }),
      invalidatesTags: ['PAYEES'],
    }),
    calculateUnionRuleAmounts: builder.mutation<
      any,
      { access_role_id: number; companyUnionConfigId?: number }
    >({
      query: ({ access_role_id, companyUnionConfigId }) => ({
        url: `/access_roles/${access_role_id}`,
        method: 'PATCH',
        body: {
          increment_rules: true,
          ...(companyUnionConfigId && { company_union_config_id: companyUnionConfigId }),
        },
      }),
    }),
  }),
});

export default api;

export const {
  useListPayeesQuery,
  useGetExistingPayeesQuery,
  useGetExistingRepresentativesQuery,
  useFetchProfileQuery,
  useLazyFetchProfileQuery,
  useListExcludedMailsQuery,
  useUpdateBusinessProfileMutation,
  useGetPayeeQuery,
  useGetPayeeDocumentsQuery,
  useCreatePayeeMutation,
  useUpdatePayeeMutation,
  useUpdatePayeeWorkLocationMutation,
  useGetPayeeEngagementQuery,
  useCreatePayeeEngagementsMutation,
  useUpdatePayeeEngagementMutation,
  useDeletePayeeEngagementMutation,
  useCreatePayeeUnionConfigsMutation,
  useUpdatePayeeUnionConfigsMutation,
  useDeletePayeeUnionConfigsMutation,
  useCreatePayeeRepresenativesMutation,
  useUpdatePayeeRepresenativesMutation,
  useDeletePayeeRepresentativesMutation,
  useListPayeeRepresentativesQuery,
  useGetPayeeRepresentativeQuery,
  useCreatePayeeChildTrustConfigsMutation,
  useUpdatePayeeChildTrustConfigsMutation,
  useDeletePayeeChildTrustConfigsMutation,
  useUpdatePayeeChildTrustConfigsBankMutation,
  useCreatePayeePayratesMutation,
  useUpdatePayeePayratesMutation,
  useDeletePayeePayratesMutation,
  useCreatePayeeAdjustmentsMutation,
  useUpdatePayeeAdjustmentsMutation,
  useDeletePayeeAdjustmentsMutation,
  useCreatePayeeOnboardingDocsMutation,
  useUpdatePayeeOnboardingDocsMutation,
  useDeletePayeeOnboardingDocMutation,
  useCreateEmpTaxProfileMutation,
  useCreateVenContLoanTaxProfileMutation,
  useUpdateEmpTaxProfileMutation,
  useUpdateVenContLoanTaxProfileMutation,
  useCreatePayeePaymentConfigMutation,
  useUpdatePayeePaymentConfigMutation,
  useSendSelfOnboardingAlertMutation,
  useSendManualOnboardingCompleteMutation,
  useSendCustomMessageMutation,
  useExportPayeesPdfMutation,
  useCreatePayeeTaxProfilesMutation,
  useGetUnionTransitionAcknowledgmentsQuery,
  useAcknowledgeUnionTransitionMutation,
  useCalculateUnionRuleAmountsMutation,
} = api;

// Generic type for any mutation trigger
export type MutationTrigger<T extends (...args: any) => any> = ReturnType<T>[0];

export type CreateEmployeeTrigger = MutationTrigger<typeof useCreatePayeeMutation>;
export type UpdatePayeeTrigger = MutationTrigger<typeof useUpdatePayeeMutation>;
export type UpdatePayeeWorkLocationTrigger = MutationTrigger<
  typeof useUpdatePayeeWorkLocationMutation
>;
export type CreateContractorTrigger = MutationTrigger<typeof useCreatePayeeMutation>;
export type CreateVendorTrigger = MutationTrigger<typeof useCreatePayeeMutation>;
export type CreateLoanoutTrigger = MutationTrigger<typeof useCreatePayeeMutation>;
export type GetPayeeEngagementTrigger = MutationTrigger<typeof useGetPayeeEngagementQuery>;
export type CreatePayeeEngagementsTrigger = MutationTrigger<
  typeof useCreatePayeeEngagementsMutation
>;
export type UpdatePayeeEngagementTrigger = MutationTrigger<typeof useUpdatePayeeEngagementMutation>;
export type DeletePayeeEngagementTrigger = MutationTrigger<typeof useDeletePayeeEngagementMutation>;
export type CreatePayeeUnionConfigsTrigger = MutationTrigger<
  typeof useCreatePayeeUnionConfigsMutation
>;
export type UpdatePayeeUnionConfigsTrigger = MutationTrigger<
  typeof useUpdatePayeeUnionConfigsMutation
>;
export type DeletePayeeUnionConfigsTrigger = MutationTrigger<
  typeof useDeletePayeeUnionConfigsMutation
>;
export type CreatePayeeRepresenativesTrigger = MutationTrigger<
  typeof useCreatePayeeRepresenativesMutation
>;
export type UpdatePayeeRepresenativesTrigger = MutationTrigger<
  typeof useUpdatePayeeRepresenativesMutation
>;
export type DeletePayeeRepresenativesTrigger = MutationTrigger<
  typeof useDeletePayeeRepresentativesMutation
>;
export type GetPayeeRepresentativeTrigger = MutationTrigger<typeof useGetPayeeRepresentativeQuery>;
export type CreatePayeeChildTrustConfigsTrigger = MutationTrigger<
  typeof useCreatePayeeChildTrustConfigsMutation
>;
export type UpdatePayeeChildTrustConfigsTrigger = MutationTrigger<
  typeof useUpdatePayeeChildTrustConfigsMutation
>;
export type DeletePayeeChildTrustConfigsTrigger = MutationTrigger<
  typeof useDeletePayeeChildTrustConfigsMutation
>;
export type UpdatePayeeChildTrustConfigsBankTrigger = MutationTrigger<
  typeof useUpdatePayeeChildTrustConfigsBankMutation
>;
export type CreatePayeePayratesTrigger = MutationTrigger<typeof useCreatePayeePayratesMutation>;
export type UpdatePayeePayratesTrigger = MutationTrigger<typeof useUpdatePayeePayratesMutation>;
export type DeletePayeePayratesTrigger = MutationTrigger<typeof useDeletePayeePayratesMutation>;
export type CreatePayeeAdjustmentsTrigger = MutationTrigger<
  typeof useCreatePayeeAdjustmentsMutation
>;
export type UpdatePayeeAdjustmentsTrigger = MutationTrigger<
  typeof useUpdatePayeeAdjustmentsMutation
>;
export type DeletePayeeAdjustmentsTrigger = MutationTrigger<
  typeof useDeletePayeeAdjustmentsMutation
>;
export type CreatePayeeOnboardingDocsTrigger = MutationTrigger<
  typeof useCreatePayeeOnboardingDocsMutation
>;
export type UpdatePayeeOnboardingDocsTrigger = MutationTrigger<
  typeof useUpdatePayeeOnboardingDocsMutation
>;
export type DeletePayeeOnboardingDocTrigger = MutationTrigger<
  typeof useDeletePayeeOnboardingDocMutation
>;
export type CreateEmpTaxProfileTrigger = MutationTrigger<typeof useCreateEmpTaxProfileMutation>;
export type CreateVenContLoanTaxProfileTrigger = MutationTrigger<
  typeof useCreateVenContLoanTaxProfileMutation
>;
export type UpdateEmpTaxProfileTrigger = MutationTrigger<typeof useUpdateEmpTaxProfileMutation>;
export type UpdateVenContLoanTaxProfileTrigger = MutationTrigger<
  typeof useUpdateVenContLoanTaxProfileMutation
>;
export type CreatePayeePaymentConfigTrigger = MutationTrigger<
  typeof useCreatePayeePaymentConfigMutation
>;
export type UpdatePayeePaymentConfigTrigger = MutationTrigger<
  typeof useUpdatePayeePaymentConfigMutation
>;
export type CreatePayeeTaxProfilesTrigger = MutationTrigger<
  typeof useCreatePayeeTaxProfilesMutation
>;
