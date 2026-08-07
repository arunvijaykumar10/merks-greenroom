import type { ReactElement } from 'react';
import type { Middleware } from '@reduxjs/toolkit';
import type { RenderOptions } from '@testing-library/react';

import { vi } from 'vitest';
import { Provider } from 'react-redux';
import { MemoryRouter } from 'react-router';
import { render } from '@testing-library/react';
import { HelmetProvider } from 'react-helmet-async';
import { configureStore, combineReducers } from '@reduxjs/toolkit';

import api from 'src/redux/api';
import { ThemeProvider } from 'src/theme';
import { createTheme } from 'src/theme/create-theme';

import { defaultSettings, SettingsProvider } from 'src/components/settings';

import { AuthContext } from 'src/auth/context/auth-context';

const theme = createTheme();

const mockAuthValue = {
  user: null,
  currentCompany: null,
  checkUserSession: () => Promise.resolve(),
  loading: false,
  authenticated: false,
  unauthenticated: true,
  errorCode: null,
  logout: vi.fn(),
  switchCompany: vi.fn(),
  accessibleCompanies: [],
};

const createTestStore = () => {
  const rootReducer = combineReducers(
    Object.values(api).reduce(
      (acc, apiSlice) => ({ ...acc, [apiSlice.reducerPath]: apiSlice.reducer }),
      {}
    )
  );

  const middlewares: Middleware[] = Object.values(api).map((apiSlice) => apiSlice.middleware);

  return configureStore({
    reducer: rootReducer,
    middleware: (getDefaultMiddleware) =>
      getDefaultMiddleware({
        serializableCheck: false,
        immutableCheck: false,
      }).concat(middlewares),
  });
};

const AllTheProviders = ({ children }: { children: React.ReactNode }) => {
  const store = createTestStore();

  return (
    <Provider store={store}>
      <MemoryRouter>
        <HelmetProvider>
          <SettingsProvider defaultSettings={defaultSettings}>
            <ThemeProvider theme={theme}>
              <AuthContext.Provider value={mockAuthValue}>{children}</AuthContext.Provider>
            </ThemeProvider>
          </SettingsProvider>
        </HelmetProvider>
      </MemoryRouter>
    </Provider>
  );
};

const customRender = (ui: ReactElement | null, options?: Omit<RenderOptions, 'wrapper'>) =>
  render(ui, { wrapper: AllTheProviders, ...options });

const renderWithStore = (ui: ReactElement | null, options?: Omit<RenderOptions, 'wrapper'>) =>
  render(ui, { wrapper: AllTheProviders, ...options });

export * from '@testing-library/react';
export { mockAuthValue, renderWithStore, createTestStore, customRender as render };
