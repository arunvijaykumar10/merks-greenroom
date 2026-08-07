import { createApi } from '@reduxjs/toolkit/query/react';

import { apiBaseQuery } from 'src/redux/apiBaseQuery';

import type { TaxFilingsResponse } from './types';

const TAXES_TAG = 'Taxes';

const api = createApi({
  reducerPath: 'taxs_api',
  baseQuery: apiBaseQuery(),
  tagTypes: [TAXES_TAG],
  endpoints: (builder) => ({
    listTaxFilings: builder.query<TaxFilingsResponse, { companyId: number }>({
      query: ({ companyId }) => ({
        url: `/companies/${companyId}/irs_tax_filings`,
        method: 'GET',
      }),
      providesTags: [],
    }),
  }),
});

export default api;
export const { useListTaxFilingsQuery } = api;
