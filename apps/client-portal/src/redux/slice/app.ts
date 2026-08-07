import type { Company } from 'src/pages/common/companies/types';

import _ from 'lodash';
import { createSlice } from '@reduxjs/toolkit';

import companiesApi from 'src/pages/common/companies/api';

export interface AppState {
  company: (Omit<Company, 'id'> & { id: number | string }) | null;
}

const initialState: AppState = {
  company: null,
};

const appSlice = createSlice({
  name: 'app',
  initialState,
  reducers: {
    setCompany: (state, action) => {
      state.company = action.payload;
    },
  },
  extraReducers: (builder) => {
    builder.addMatcher(companiesApi.endpoints.getCompany.matchFulfilled, (state, action) => {
      const companyData = action.payload;
      const companyId = companyData?.data?.company?.id;
      const stateCompanyId = state.company?.id;

      if (_.isString(stateCompanyId) || !stateCompanyId) return;
      if (companyId !== stateCompanyId) return;

      const company = companyData?.data?.company;
      state.company = company;
    });
  },
});

export const { setCompany } = appSlice.actions;

export default appSlice.reducer;
