import qs from 'qs';
import _ from 'lodash';
import { fetchAuthSession } from 'aws-amplify/auth';
import { retry, fetchBaseQuery } from '@reduxjs/toolkit/query/react';

import { CONFIG } from 'src/global-config';

import { setAppToken } from './slice/auth';

import type { RootState } from './store';

interface SetCompanyResponse {
  app_token: string;
  company: { id: number; name: string };
}

const prepareHeaders = async (headers: Headers, { getState }: { getState: () => unknown }) => {
  if (headers.has('no-auth')) return headers;

  const session = await fetchAuthSession();
  const accessToken = session.tokens?.accessToken?.toString();
  const { appToken } = _.get(getState(), 'auth', { token: '', appToken: '' });

  if (accessToken) {
    headers.set('Authorization', `Bearer ${accessToken}`);
    headers.set('Accept', 'application/json');
    headers.set('Content-Encoding', 'gzip');
  }
  if (appToken) {
    headers.set('X-App-Token', appToken);
  }

  return headers;
};

const refreshAppToken = async (
  baseQuery: any,
  api: any,
  extraOptions: any,
  currentCompanyId: number
) => {
  const refreshResult = await baseQuery(
    { url: '/session/company/set', method: 'POST', body: { company_id: currentCompanyId } },
    api,
    extraOptions
  );

  if (refreshResult.data) {
    const { app_token } = refreshResult.data as SetCompanyResponse;
    api.dispatch(setAppToken(app_token));
    return true;
  }
  return false;
};

const handle401Error = async (
  result: any,
  args: any,
  api: any,
  extraOptions: any,
  baseQuery: any
) => {
  const requestUrl = typeof args === 'string' ? args : args.url;
  if (requestUrl === '/session/company/set') return result;

  try {
    await fetchAuthSession({ forceRefresh: true });
    result = await baseQuery(args, api, extraOptions);

    if (result?.error?.status === 401) {
      const state = api.getState() as RootState;
      const currentCompanyId = state.app?.company?.id;

      if (currentCompanyId && typeof currentCompanyId === 'number') {
        const refreshed = await refreshAppToken(baseQuery, api, extraOptions, currentCompanyId);
        if (refreshed) {
          result = await baseQuery(args, api, extraOptions);
        }
      }
    }
  } catch (err) {
    console.error('Token refresh failed', err);
  }

  return result;
};

export const apiBaseQuery = () =>
  retry(
    async (args, api, extraOptions) => {
      const baseQuery = fetchBaseQuery({
        baseUrl: CONFIG.apiHost,
        prepareHeaders,
        paramsSerializer: (params: Record<string, any>) =>
          _.chain(params)
            .omitBy((v) => {
              const isEmpty = (_.isString(v) || _.isArray(v)) && _.isEmpty(v);
              return _.isNil(v) || isEmpty;
            })
            .thru((p) => qs.stringify(p, { arrayFormat: 'brackets', encode: false }))
            .value(),
      });

      let result = await baseQuery(args, api, extraOptions);

      if (result?.error?.status === 401) {
        result = await handle401Error(result, args, api, extraOptions, baseQuery);
      }

      return result;
    },
    { maxRetries: 0 }
  );
