import { it, vi, expect, describe } from 'vitest';

import { render, screen } from 'src/test/test-utils';

import SignInPage from '../sign-in';

// Mock SignInView directly
vi.mock('src/auth/view/SignInView', () => ({
  default: () => <div>Mock Sign In View</div>,
}));

// Mock Helmet from react-helmet-async
vi.mock('react-helmet-async', () => ({
  Helmet: ({ children }: { children: React.ReactNode }) => (
    <div data-testid="helmet">{children}</div>
  ),
  HelmetProvider: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
}));

// Mock CONFIG from global-config
vi.mock('src/global-config', () => ({
  CONFIG: {
    appName: 'Greenroom',
  },
}));

describe('<SignInPage />', () => {
  it('renders SignInView and sets the document title via Helmet', async () => {
    render(<SignInPage />);

    expect(screen.getByText('Mock Sign In View')).toBeInTheDocument();
    expect(screen.getByTestId('helmet')).toBeInTheDocument();
    // Use a more flexible text matcher to handle potential whitespace issues
    expect(
      screen.getByText(
        (content, element) => content.includes('Sign in') && content.includes('Greenroom')
      )
    ).toBeInTheDocument();
  });
});
