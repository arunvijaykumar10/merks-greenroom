import { createApi } from '@reduxjs/toolkit/query/react';

import auth_api from 'src/pages/common/auth/api';
import { apiBaseQuery } from 'src/redux/apiBaseQuery';

import type { Company } from './companies/types';
import type { AdminRolesResponse } from './auth/types';
import type {
  Union,
  UnionsResponse,
  UserProfileType,
  JobTitleResponse,
  PresignedUrlParams,
  BusinessProfileType,
  PresignedUrlResponse,
  EmployeeRolesResponse,
  CompanyAdminsResponse,
  WorkLocationsResponse,
  ExistingPayeesResponse,
  BusinessProfilesResponse,
  CompanySelectionResponse,
} from './types';

const USER_PROFILES = 'USER_PROFILES';
const BUSINESS_PROFILES = 'BUSINESS_PROFILES';
const SET_COMPANY = 'SET_COMPANY';
const COMPANY_ADMINS = 'COMPANY_ADMINS';
const EMPLOYEE_ROLES = 'EMPLOYEE_ROLES';

const api = createApi({
  reducerPath: 'common_api',
  baseQuery: apiBaseQuery(),
  tagTypes: [USER_PROFILES, BUSINESS_PROFILES, SET_COMPANY, COMPANY_ADMINS, EMPLOYEE_ROLES],
  endpoints: (builder) => ({
    adminRoles: builder.query<AdminRolesResponse, void>({
      query: () => ({
        url: '/roles/admin',
        method: 'GET',
      }),
    }),
    employeeRoles: builder.query<
      EmployeeRolesResponse,
      { companyId?: number; companyUnionConfigId?: number }
    >({
      query: ({ companyId, companyUnionConfigId } = {}) => ({
        url: '/roles/employee',
        method: 'GET',
        params: companyId
          ? { company_id: companyId, company_union_config_id: companyUnionConfigId }
          : undefined,
      }),
      providesTags: [EMPLOYEE_ROLES],
    }),
    listUnions: builder.query<UnionsResponse, void>({
      query: () => ({
        url: '/unions',
        method: 'GET',
      }),
    }),
    getUnion: builder.query<Union, number>({
      query: (id) => ({
        url: `/unions/${id}`,
        method: 'GET',
      }),
    }),
    getRole: builder.query<JobTitleResponse, { jobTitleId: number; companyUnionConfigId?: number }>(
      {
        query: ({ jobTitleId, companyUnionConfigId }) => ({
          url: `/access_roles/${jobTitleId}`,
          method: 'GET',
          params: companyUnionConfigId
            ? { company_union_config_id: companyUnionConfigId }
            : undefined,
        }),
        providesTags: (_result, _error, { jobTitleId }) => [
          { id: jobTitleId, type: EMPLOYEE_ROLES },
          EMPLOYEE_ROLES,
        ],
      }
    ),
    updateAccessRole: builder.mutation<
      JobTitleResponse,
      {
        roleId: number;
        company_union_config_id?: number;
        non_weekly_compensation_rules?: { total_hourly_rate: number; earning_code?: string };
      }
    >({
      query: ({ roleId, ...body }) => ({
        url: `/access_roles/${roleId}`,
        method: 'PATCH',
        body,
      }),
      invalidatesTags: (_result, _error, { roleId }) => [
        { id: roleId, type: EMPLOYEE_ROLES },
        EMPLOYEE_ROLES,
      ],
    }),
    updateUserProfile: builder.mutation<
      CompanySelectionResponse,
      { userProfileId: number; legal_status: string }
    >({
      query: ({ userProfileId, ...body }) => ({
        url: `/user_profiles/${userProfileId}`,
        method: 'PATCH',
        body,
      }),
      invalidatesTags: [USER_PROFILES],
    }),
    getUserProfile: builder.query<{ user: UserProfileType }, number>({
      query: (userProfileId) => ({
        url: `/user_profiles/${userProfileId}`,
        method: 'GET',
      }),
      providesTags: (_result, _error, userProfileId) => [
        { type: USER_PROFILES, id: userProfileId },
      ],
    }),
    getExistingPayees: builder.query<ExistingPayeesResponse, void>({
      query: () => ({
        url: '/existing_payees',
        method: 'GET',
      }),
      providesTags: [USER_PROFILES],
    }),
    getBusinessProfile: builder.query<{ business_profile: BusinessProfileType }, number>({
      query: (businessProfileId) => ({
        url: `/business_profiles/${businessProfileId}`,
        method: 'GET',
      }),
      providesTags: [BUSINESS_PROFILES],
    }),
    getExistingBusinessProfiles: builder.query<BusinessProfilesResponse, void>({
      query: () => ({
        url: '/business_profiles/existing_user',
        method: 'GET',
      }),
      providesTags: [BUSINESS_PROFILES],
    }),
    downloadBoilerplateCostCodes: builder.mutation<Blob, void>({
      query: () => ({
        url: '/cost_codes/boilerplate/download',
        method: 'GET',
        responseHandler: (response: Response) => response.blob(),
      }),
    }),
    getCompanyAdmins: builder.query<CompanyAdminsResponse, number>({
      query: (companyId) => ({
        url: `/companies/${companyId}/company_members/admin/company`,
        method: 'GET',
      }),
      providesTags: [COMPANY_ADMINS],
    }),
    workLocations: builder.query<WorkLocationsResponse, void>({
      query: () => ({
        url: '/work_locations',
        method: 'GET',
      }),
    }),
    switchCompany: builder.mutation<{ app_token: string }, { user_id: number; company_id: number }>(
      {
        query: ({ user_id, company_id }) => ({
          url: '/session/company/set',
          method: 'POST',
          body: { user_id, company_id, exp: Math.round(Date.now() / 1000) },
        }),
        invalidatesTags: [USER_PROFILES, BUSINESS_PROFILES, SET_COMPANY],
        async onQueryStarted(_args, { dispatch, queryFulfilled }) {
          try {
            await queryFulfilled;
            dispatch(auth_api.util.invalidateTags(['ME']));
          } catch (error) {
            console.error('Error during enquiry invalidation:', error);
          }
        },
      }
    ),
    getAccessibleCompanies: builder.query<CompanySelectionResponse['data']['companies'], void>({
      query: () => ({
        url: '/session/companies/list',
        method: 'GET',
      }),
    }),
    getCurrentCompany: builder.query<Company, void>({
      query: () => ({
        url: '/session/company/current',
        method: 'GET',
      }),
      providesTags: [USER_PROFILES, BUSINESS_PROFILES, SET_COMPANY],
    }),

    allPayees: builder.query<{ status: string; data: any[] }, void>({
      query: () => ({
        url: '/user_profiles/all/payees',
        method: 'GET',
      }),
    }),

    allAuditLogs: builder.query<{ status: string; data: any[] }, void>({
      query: () => ({
        url: '/user_profiles/all/audit_logs',
        method: 'GET',
      }),
    }),

    allCompaniesReports: builder.query<
      { companies: Array<{ id: number; name: string; reports_count: number }> },
      void
    >({
      query: () => ({
        url: '/reports/companies/all',
        method: 'GET',
      }),
    }),
    allCompaniesPayrolls: builder.query<
      { companies: Array<{ id: number; name: string; pending_payrolls_count: number }> },
      void
    >({
      query: () => ({
        url: 'user_profiles/all/payrolls',
        method: 'GET',
      }),
    }),
    getPresignedUrl: builder.mutation<PresignedUrlResponse, PresignedUrlParams>({
      query: (fileData) => ({
        url: '/uploads/urls/presigned',
        method: 'POST',
        body: fileData,
      }),
    }),
  }),
});

export default api;
export const {
  useAdminRolesQuery,
  useEmployeeRolesQuery,
  useListUnionsQuery,
  useGetUnionQuery,
  useGetRoleQuery,
  useUpdateAccessRoleMutation,
  useUpdateUserProfileMutation,
  useGetUserProfileQuery,
  useGetExistingPayeesQuery,
  useGetBusinessProfileQuery,
  useGetExistingBusinessProfilesQuery,
  useDownloadBoilerplateCostCodesMutation,
  useGetCompanyAdminsQuery,
  useWorkLocationsQuery,
  useSwitchCompanyMutation,
  useGetAccessibleCompaniesQuery,
  useGetCurrentCompanyQuery,
  useLazyGetCurrentCompanyQuery,
  useAllPayeesQuery,
  useAllAuditLogsQuery,
  useAllCompaniesReportsQuery,
  useAllCompaniesPayrollsQuery,
  useGetPresignedUrlMutation,
} = api;
