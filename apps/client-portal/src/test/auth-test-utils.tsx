import { vi } from 'vitest';
import { MemoryRouter } from 'react-router';
import { render } from '@testing-library/react';
import { HelmetProvider } from 'react-helmet-async';

// Common mock for global config - this is safe to share
export const mockGlobalConfig = () => {
  vi.mock('src/global-config', () => ({
    CONFIG: { appName: 'TestApp' },
  }));
};

// Common render helper for auth pages
export const renderWithProviders = (component: React.ReactElement) =>
  render(
    <HelmetProvider>
      <MemoryRouter>{component}</MemoryRouter>
    </HelmetProvider>
  );
