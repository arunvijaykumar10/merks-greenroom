import _ from 'lodash';

import type { RootState } from '../store';

export const selectCurrentCompany = (state: RootState) => state.app.company;
export const selectCurrentCompanyId = (state: RootState) =>
  _.isString(state.app.company?.id) ? 0 : state.app.company?.id || 0;
export const selectCurrentUser = (state: RootState) => state.auth.user;
