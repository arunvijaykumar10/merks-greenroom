import { it, vi, expect, describe } from 'vitest';

import { render, screen } from 'src/test/test-utils';

import ResetPasswordPage from '../reset-password';

// Mock ResetPasswordView directly
vi.mock('src/auth/view/ResetPasswordView', () => ({
  default: () => <div>Mock Reset Password View</div>,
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

describe('<ResetPasswordPage />', () => {
  it('renders ResetPasswordView and sets the document title via Helmet', async () => {
    render(<ResetPasswordPage />);

    expect(screen.getByText('Mock Reset Password View')).toBeInTheDocument();
    expect(screen.getByTestId('helmet')).toBeInTheDocument();
    // Use a more flexible text matcher to handle potential whitespace issues
    expect(
      screen.getByText(
        (content, element) =>
          content.includes('Reset password') &&
          content.includes('Amplify') &&
          content.includes('Greenroom')
      )
    ).toBeInTheDocument();
  });
});
