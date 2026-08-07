import { createApi } from '@reduxjs/toolkit/query/react';

import { apiBaseQuery } from 'src/redux/apiBaseQuery';

import type { User, LoginResponse, ProfileResponse, RegistrationParams } from './types';

const api = createApi({
  reducerPath: 'roles_api',
  baseQuery: apiBaseQuery(),
  tagTypes: ['Profile', 'NotificationPreferences', 'ME'],
  endpoints: (builder) => ({
    login: builder.mutation<LoginResponse, { email: string }>({
      query: (body) => ({
        url: '/session',
        method: 'POST',
        body,
      }),
    }),
    logout: builder.mutation<void, void>({
      query: () => ({
        url: '/session',
        method: 'DELETE',
      }),
    }),
    profile: builder.query<ProfileResponse, void>({
      query: () => ({
        url: '/user_profiles/me',
        method: 'GET',
      }),
      providesTags: ['Profile', 'ME'],
    }),
    updateProfile: builder.mutation<
      ProfileResponse,
      { user_profile: Partial<User>; role_id?: number }
    >({
      query: (body) => ({
        url: '/user_profiles/me',
        method: 'PATCH',
        body,
      }),
      invalidatesTags: ['Profile', 'ME'],
    }),
    register: builder.mutation<void, RegistrationParams>({
      query: (body) => ({
        url: '/register',
        method: 'POST',
        body,
      }),
    }),
    passwordReset: builder.mutation<{ status: string; message: string }, { email: string }>({
      query: (body) => ({
        url: '/emails/password/reset',
        method: 'POST',
        body,
      }),
    }),
    notificationPreferences: builder.query<any, void>({
      query: () => ({
        url: '/notification_preferences',
        method: 'GET',
      }),
      providesTags: ['NotificationPreferences'],
    }),
    updateNotificationPreferences: builder.mutation<{ status: string }, { settings: any }>({
      query: (body) => ({
        url: '/notification_preferences',
        method: 'PATCH',
        body,
      }),
      invalidatesTags: ['NotificationPreferences'],
    }),
  }),
});

export default api;
export const {
  useLoginMutation,
  useLogoutMutation,
  useProfileQuery,
  useUpdateProfileMutation,
  useRegisterMutation,
  usePasswordResetMutation,
  useNotificationPreferencesQuery,
  useUpdateNotificationPreferencesMutation,
} = api;
