import { it, vi, expect, describe } from 'vitest';

import { render, screen } from 'src/test/test-utils';

import SignUpPage from '../sign-up';

// Mock SignUpView directly
vi.mock('src/auth/view/SignUpView', () => ({
  default: () => <div>Mock Sign Up View</div>,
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

describe('<SignUpPage />', () => {
  it('renders SignUpView and sets the document title via Helmet', async () => {
    render(<SignUpPage />);

    expect(screen.getByText('Mock Sign Up View')).toBeInTheDocument();
    expect(screen.getByTestId('helmet')).toBeInTheDocument();
    // Use a more flexible text matcher to handle potential whitespace issues
    expect(
      screen.getByText(
        (content, _element) => content.includes('Sign up') && content.includes('Greenroom')
      )
    ).toBeInTheDocument();
  });
});
