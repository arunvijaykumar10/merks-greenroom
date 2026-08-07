import type { ProfileResponse } from 'src/pages/common/auth/types';
import type { ApiErrorResponse } from 'src/pages/common/companies/types';

import _ from 'lodash';
import { toast } from 'sonner';
import { Amplify } from 'aws-amplify';
import { useSetState } from 'minimal-shared/hooks';
import { fetchAuthSession } from 'aws-amplify/auth';
import { useMemo, useState, useEffect, useCallback } from 'react';

import { useRouter } from 'src/routes/hooks';

import { CONFIG } from 'src/global-config';
import { setCompany } from 'src/redux/slice/app';
import { setUser, setAppToken } from 'src/redux/slice/auth';
import { useProfileQuery } from 'src/pages/common/auth/api';
import { useLazyGetCompanyQuery } from 'src/pages/common/companies/api';
import { dispatch, persistor, resetStore, useSelector } from 'src/redux/store';
import { selectCurrentCompany, selectCurrentCompanyId } from 'src/redux/slice/selectors';
import { useSwitchCompanyMutation, useGetAccessibleCompaniesQuery } from 'src/pages/common/api';

import { AuthContext } from './auth-context';
import { signOut as amplifySignOut } from './action';

// ----------------------------------------------------------------------

Amplify.configure({
  Auth: {
    Cognito: {
      userPoolId: CONFIG.amplify.userPoolId,
      userPoolClientId: CONFIG.amplify.userPoolWebClientId,
    },
  },
});

// ----------------------------------------------------------------------

type Props = Readonly<{
  children: React.ReactNode;
}>;

export function AuthProvider({ children }: Props) {
  const { state, setState } = useSetState<{
    user: ProfileResponse | null;
    loading: boolean;
    authenticated: boolean;
  }>({
    user: null,
    loading: true,
    authenticated: false,
  });

  const [errorCode, setErrorCode] = useState<number | null>(null);
  const [isLoggingOut, setIsLoggingOut] = useState<boolean>(false);
  const [isSwitchingCompany, setIsSwitchingCompany] = useState<boolean>(false);
  const { data: accessibleCompaniesResponse, refetch: refetchAccessibleCompanies } =
    useGetAccessibleCompaniesQuery(undefined, {
      skip: !state.authenticated,
    });
  const accessibleCompanies = useMemo(
    () => accessibleCompaniesResponse || [],
    [accessibleCompaniesResponse]
  );

  const router = useRouter();

  const status = useMemo(() => {
    if (state.loading) return 'loading';
    if (state.authenticated) return 'authenticated';
    return 'unauthenticated';
  }, [state.loading, state.authenticated]);

  const {
    data: userDetails,
    isLoading: isProfileLoading,
    isError,
    error,
  } = useProfileQuery(undefined, {
    skip: !state.authenticated,
  });

  const [switchingCompany] = useSwitchCompanyMutation();
  const currentCompanyFromState = useSelector(selectCurrentCompany);
  const currentCompanyId = useSelector(selectCurrentCompanyId);
  const shouldSkipCompanyQuery =
    !state.authenticated || !currentCompanyFromState || _.isString(currentCompanyFromState.id);

  const [getCompany, { isLoading: isCompanyLoading }] = useLazyGetCompanyQuery();

  const checkUserSession = useCallback(async () => {
    try {
      setErrorCode(null);

      const authSession = (await fetchAuthSession()).tokens;

      if (authSession) {
        setState({ loading: false, authenticated: true, user: null });
      } else {
        setState({ user: null, loading: false, authenticated: false });
      }
    } catch (err) {
      console.error(err);
      setState({ user: null, loading: false, authenticated: false });
    }
  }, [setState]);

  useEffect(() => {
    checkUserSession();
  }, [checkUserSession]);

  const handleLogout = useCallback(async () => {
    try {
      setIsLoggingOut(true);
      setState({ user: null, loading: true, authenticated: false });
      await amplifySignOut();
      localStorage.clear();
      persistor.purge();
      resetStore();
      setIsLoggingOut(false);
      setState({ user: null, loading: false, authenticated: false });
    } catch (logoutError) {
      console.error(logoutError);
      toast.error('Unable to logout!');
      setState({ user: null, loading: false, authenticated: false });
    }
  }, [setState]);

  const switchCompany = useCallback(
    async (companyId: string | number, isNewCompany = false) => {
      setIsSwitchingCompany(true);
      try {
        if (_.isString(companyId)) {
          dispatch(setCompany({ id: companyId, name: _.startCase(companyId) }));
        } else {
          const result = await switchingCompany({
            user_id: _.toNumber(state.user?.user?.id),
            company_id: companyId,
          }).unwrap();
          const appToken = result.app_token;
          localStorage.setItem('app_token', appToken);

          const payload = JSON.parse(atob(appToken.split('.')[1]));
          const companyID = payload.company_id;
          const updatedCompany = await getCompany(companyID).unwrap();

          if (updatedCompany?.data?.company) {
            dispatch(setAppToken(appToken));
            dispatch(setCompany(updatedCompany.data.company));
            refetchAccessibleCompanies();
            toast.success(
              isNewCompany ? 'Company registered successfully' : 'Company switched successfully'
            );
          } else {
            toast.error('Company data not found');
            return;
          }
        }
        router.push('/dashboard');
      } catch (switchError) {
        const apiError = switchError as ApiErrorResponse;
        const errorMessage = apiError?.data?.message || 'Failed to switch company';
        toast.error(errorMessage);
        console.error('Error switching company:', switchError);
      } finally {
        setIsSwitchingCompany(false);
      }
    },
    [switchingCompany, getCompany, router, state.user?.user?.id, refetchAccessibleCompanies]
  );

  useEffect(() => {
    if (state.authenticated && userDetails && !_.isEmpty(userDetails)) {
      setState({ user: userDetails, authenticated: true, loading: false });
      dispatch(setUser(userDetails));
    }
  }, [userDetails, state.authenticated, setState]);

  useEffect(() => {
    if (isError && error && 'status' in error) {
      setErrorCode(error.status as number);
    } else {
      setErrorCode(null);
    }
  }, [isError, error]);

  useEffect(() => {
    if (!shouldSkipCompanyQuery) {
      const fetchCompany = async () => {
        try {
          const companyResponse = await getCompany(currentCompanyId).unwrap();
          if (companyResponse.data.company) {
            dispatch(setCompany(companyResponse.data.company));
          }
        } catch (err) {
          console.error('Failed to fetch current company', err);
        }
      };
      fetchCompany();
    }
  }, [shouldSkipCompanyQuery, getCompany, currentCompanyId]);

  useEffect(() => {
    if (currentCompanyId) {
      (async () => {
        const companyResponse = await getCompany(currentCompanyId);
        const companyErrorCode =
          companyResponse.error && 'status' in companyResponse.error
            ? companyResponse.error.status
            : undefined;
        if (companyErrorCode === 404) {
          dispatch(setCompany(null));
          router.push('dashboard');
        }
      })();
    }
  }, [currentCompanyId, getCompany, router]);

  useEffect(() => {
    const companyIdFromState = currentCompanyFromState?.id;
    if (_.isNumber(companyIdFromState) && currentCompanyId) {
      (async () => {
        const companyResponse = await getCompany(companyIdFromState);
        const companyErrorCode =
          companyResponse.error && 'status' in companyResponse.error
            ? companyResponse.error.status
            : undefined;
        if (companyErrorCode) {
          dispatch(setCompany(null));
          router.push('dashboard');
        }
      })();
    }
  }, [currentCompanyFromState?.id, getCompany, router, currentCompanyId]);

  const isLoading = useMemo(
    () =>
      state.loading ||
      isProfileLoading ||
      isCompanyLoading ||
      isSwitchingCompany ||
      isLoggingOut ||
      status === 'loading',
    [state.loading, isProfileLoading, isCompanyLoading, isSwitchingCompany, isLoggingOut, status]
  );

  const memoizedValue = useMemo(
    () => ({
      user: state.user,
      currentCompany: currentCompanyFromState,
      checkUserSession,
      errorCode,
      loading: isLoading,
      authenticated: status === 'authenticated',
      unauthenticated: status === 'unauthenticated',
      logout: handleLogout,
      switchCompany,
      accessibleCompanies,
    }),
    [
      state.user,
      status,
      isLoading,
      handleLogout,
      errorCode,
      checkUserSession,
      switchCompany,
      currentCompanyFromState,
      accessibleCompanies,
    ]
  );

  return <AuthContext.Provider value={memoizedValue}>{children}</AuthContext.Provider>;
}
