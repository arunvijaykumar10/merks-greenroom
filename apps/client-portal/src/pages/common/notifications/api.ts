import { createApi } from '@reduxjs/toolkit/query/react';

import { apiBaseQuery } from 'src/redux/apiBaseQuery';

export interface NotificationResponse {
  id: number;
  user_profile_id: number;
  message: string;
  read_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface PaginationInfo {
  page: number;
  pages: number;
  count: number;
  limit: number;
  next: number | null;
  prev: number | null;
}

export interface NotificationsApiResponse {
  notifications: NotificationResponse[];
  pagination: PaginationInfo;
}

const api = createApi({
  reducerPath: 'notifications_api',
  baseQuery: apiBaseQuery(),
  tagTypes: ['Notifications'],
  endpoints: (builder) => ({
    getNotifications: builder.query<NotificationsApiResponse, { page?: number }>({
      query: ({ page = 1 } = {}) => ({
        url: '/notifications',
        method: 'GET',
        params: { page },
      }),
      providesTags: ['Notifications'],
    }),
    markAllAsRead: builder.mutation<void, void>({
      query: () => ({
        url: '/notifications/status/read_all',
        method: 'POST',
      }),
      invalidatesTags: ['Notifications'],
    }),
    markAsRead: builder.mutation<void, number>({
      query: (id) => ({
        url: `/notifications/${id}/status/read`,
        method: 'POST',
      }),
      invalidatesTags: ['Notifications'],
    }),
  }),
});

export default api;
export const {
  useGetNotificationsQuery,
  useLazyGetNotificationsQuery,
  useMarkAllAsReadMutation,
  useMarkAsReadMutation,
} = api;
