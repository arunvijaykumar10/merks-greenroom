import { createApi } from '@reduxjs/toolkit/query/react';

import commonApi from 'src/pages/common/api';
import { apiBaseQuery } from 'src/redux/apiBaseQuery';

import type {
  InviteUserParams,
  InviteUserRequest,
  UserProfileParams,
  ListUsersResponse,
} from './types';

const USERS_TAG = 'Users';

const api = createApi({
  reducerPath: 'users_api',
  baseQuery: apiBaseQuery(),
  tagTypes: [USERS_TAG],
  endpoints: (builder) => ({
    listUsers: builder.query<
      ListUsersResponse,
      {
        page?: number;
        limit?: number;
        search?: string;
        status?: string;
        sort_by?: string;
        sort_direction?: string;
      }
    >({
      query: (params = {}) => ({
        url: '/user_profiles',
        method: 'GET',
        params,
      }),
      providesTags: [USERS_TAG],
    }),
    getInvite: builder.query<InviteUserParams, void>({
      query: () => ({
        url: '/users/invite',
        method: 'GET',
      }),
      providesTags: [USERS_TAG],
    }),
    inviteUser: builder.mutation<void, InviteUserRequest>({
      query: (body) => ({
        url: '/users/invite',
        method: 'POST',
        body,
      }),
      invalidatesTags: [USERS_TAG],
    }),
    skipTask: builder.mutation<void, void>({
      query: () => ({
        url: '/users/invite/skip',
        method: 'PATCH',
      }),
      invalidatesTags: [USERS_TAG],
    }),
    updateUser: builder.mutation<
      void,
      {
        id: number;
        user_profile: UserProfileParams;
      }
    >({
      query: ({ id, user_profile }) => ({
        url: `/user_profiles/${id}`,
        method: 'PATCH',
        body: { user_profile },
      }),
      invalidatesTags: [USERS_TAG],
      async onQueryStarted(_args, { dispatch, queryFulfilled }) {
        try {
          await queryFulfilled;
          dispatch(commonApi.util.invalidateTags(['COMPANY_ADMINS']));
        } catch (error) {
          console.error('Error invalidating company admins cache:', error);
        }
      },
    }),
    activateAdmin: builder.mutation<{ message: string }, { companyId: number; memberId: number }>({
      query: ({ companyId, memberId }) => ({
        url: `/companies/${companyId}/company_members/${memberId}/status/activate`,
        method: 'PATCH',
      }),
      invalidatesTags: [USERS_TAG],
    }),
    deactivateAdmin: builder.mutation<{ message: string }, { companyId: number; memberId: number }>(
      {
        query: ({ companyId, memberId }) => ({
          url: `/companies/${companyId}/company_members/${memberId}/status/deactivate`,
          method: 'PATCH',
        }),
        invalidatesTags: [USERS_TAG],
      }
    ),
    updateAdminRole: builder.mutation<
      { message: string },
      { companyId: number; memberId: number; roleId: number }
    >({
      query: ({ companyId, memberId, roleId }) => ({
        url: `/companies/${companyId}/company_members/${memberId}`,
        method: 'PATCH',
        body: { company_member: { access_role_id: roleId } },
      }),
      invalidatesTags: [USERS_TAG],
    }),
    checkUsers: builder.query<{ status: string; exists: boolean }, { email: string }>({
      query: ({ email }) => ({
        url: `/user_profiles/email/search?email=${encodeURIComponent(email)}`,
        method: 'GET',
      }),
      providesTags: [USERS_TAG],
    }),
  }),
});

export default api;
export const {
  useListUsersQuery,
  useGetInviteQuery,
  useInviteUserMutation,
  useUpdateUserMutation,
  useSkipTaskMutation,
  useActivateAdminMutation,
  useDeactivateAdminMutation,
  useUpdateAdminRoleMutation,
  useLazyCheckUsersQuery,
} = api;
