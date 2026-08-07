import dayjs from 'dayjs';
import { createListenerMiddleware } from '@reduxjs/toolkit';

import companiesApi from 'src/pages/common/companies/api';

import type { AppState } from '../slice/app';

// Create listener middleware for side effects
export const listenerMiddleware = createListenerMiddleware();

// Add listener for union transition processing
listenerMiddleware.startListening({
  matcher: companiesApi.endpoints.getCompany.matchFulfilled,
  effect: async (action, listenerApi) => {
    const companyData = action.payload;
    const company = companyData?.data?.company;
    const companyId = company?.id;

    if (!companyId) return;

    // Get current company from store
    const state = listenerApi.getState() as { app: AppState };
    const currentCompanyId = state.app.company?.id;

    // Only proceed if the payload company matches the current company
    if (currentCompanyId !== companyId) return;

    const today = dayjs().format('YYYY-MM-DD');

    if (
      company?.union_transition_status === 'complete' &&
      company?.effective_start_date &&
      (dayjs(company.effective_start_date).isSame(dayjs(today), 'day') ||
        dayjs(company.effective_start_date).isBefore(dayjs(today), 'day'))
    ) {
      // Dispatch the mutation
      listenerApi.dispatch(companiesApi.endpoints.processUnionTransitions.initiate({ companyId }));
    }
  },
});
