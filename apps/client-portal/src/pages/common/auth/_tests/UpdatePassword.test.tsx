import { it, vi, expect, describe } from 'vitest';

import { render, screen } from 'src/test/test-utils';

import UpdatePasswordPage from '../update-password';

// Mock UpdatePasswordView directly
vi.mock('src/auth/view/UpdatePasswordView', () => ({
  default: () => <div>Mock Update Password View</div>,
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

describe('<UpdatePasswordPage />', () => {
  it('renders UpdatePasswordView and sets the document title via Helmet', async () => {
    render(<UpdatePasswordPage />);

    expect(screen.getByText('Mock Update Password View')).toBeInTheDocument();
    expect(screen.getByTestId('helmet')).toBeInTheDocument();
    // Use a more flexible text matcher to handle potential whitespace issues
    expect(
      screen.getByText(
        (content, element) =>
          content.includes('Update password') &&
          content.includes('Amplify') &&
          content.includes('Greenroom')
      )
    ).toBeInTheDocument();
  });
});
