import { it, vi, expect, describe } from 'vitest';

import { render, screen } from 'src/test/test-utils';

import VerifyPage from '../verify';

// Mock VerifyOTPView directly
vi.mock('src/auth/view/VerifyOTPView', () => ({
  default: () => <div>Mock Verify OTP View</div>,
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

describe('<VerifyPage />', () => {
  it('renders VerifyOTPView and sets the document title via Helmet', async () => {
    render(<VerifyPage />);

    expect(screen.getByText('Mock Verify OTP View')).toBeInTheDocument();
    expect(screen.getByTestId('helmet')).toBeInTheDocument();
    // Use a more flexible text matcher to handle potential whitespace issues
    expect(
      screen.getByText(
        (content, element) =>
          content.includes('Verify') && content.includes('Amplify') && content.includes('Greenroom')
      )
    ).toBeInTheDocument();
  });
});
