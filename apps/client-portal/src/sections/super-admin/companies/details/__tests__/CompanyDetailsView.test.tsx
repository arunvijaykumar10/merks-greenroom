import { it, vi, expect, describe, beforeEach } from 'vitest';

import { render, screen } from 'src/test/test-utils';

import CompanyDetailsView from '../CompanyDetailsView';
import { useReviewDetails } from '../useReviewDetails';

// Mock the custom hook that provides all the data and logic
vi.mock('../useReviewDetails');

// Mock useAuthContext
vi.mock('src/auth/hooks', () => ({
  useAuthContext: () => ({
    user: { user: { id: 1 } },
    authenticated: true,
  }),
}));

// Mock SplashScreen component
vi.mock('src/components/loading-screen', () => ({
  SplashScreen: () => <div data-testid="splash-screen" />,
}));

// Mock all child components to isolate the CompanyDetailsView component.
// This allows us to test its rendering logic without testing the children's implementation.
vi.mock('../BankConfig', () => ({
  BankConfig: () => <div data-testid="bank-config" />,
}));
vi.mock('../AddressInfo', () => ({
  AddressInfo: () => <div data-testid="address-info" />,
}));
vi.mock('../UnionConfig', () => ({
  UnionConfig: () => <div data-testid="union-config" />,
}));
vi.mock('../CompanyHeader', () => ({
  CompanyHeader: ({ company, status }: { company: { name: string }; status: string }) => (
    <div data-testid="company-header">
      {company.name} - {status}
    </div>
  ),
}));
vi.mock('../PayrollConfig', () => ({
  PayrollConfig: () => <div data-testid="payroll-config" />,
}));
vi.mock('../ReviewActions', () => ({
  ReviewActions: () => <div data-testid="review-actions" />,
}));
vi.mock('../SignaturesCard', () => ({
  SignaturesCard: () => <div data-testid="signatures-card" />,
}));
vi.mock('../ReviewStatusBanner', () => ({
  ReviewStatusBanner: ({ status, reviewedAt }: { status: string; reviewedAt?: string }) => (
    <div data-testid="review-status-banner">
      {status} - {reviewedAt || ''}
    </div>
  ),
}));
vi.mock('../CompanyDetailsToolbar', () => ({
  CompanyDetailsToolbar: ({ name, status }: { name: string; status: string }) => (
    <div data-testid="company-details-toolbar">
      {name} - {status}
    </div>
  ),
}));

const mockCompany = {
  id: 1,
  name: 'Test Company LLC',
  fein: '12-3456789',
  company_type: 'llc',
  phone: '555-555-5555',
  created_at: '2023-01-01T12:00:00Z',
  updated_at: '2023-10-10T12:00:00Z',
  signature_type: 'single',
  signature_url: 'http://example.com/sig.png',
  secondary_signature_url: '',
  bank_config: { authorized: true },
  union_config: { active: false },
  payroll_config: { frequency: 'weekly' },
  addresses: [],
  approved: false,
};

const mockCurrentAddress = {
  address_line_1: '123 Main St',
  city: 'Anytown',
  state: 'AN',
  zip_code: '12345',
  country: 'USA',
};

describe('CompanyDetailsView', () => {
  beforeEach(() => {
    // Reset mocks before each test
    vi.mocked(useReviewDetails).mockClear();
  });

  it('should render SplashScreen while loading', () => {
    vi.mocked(useReviewDetails).mockReturnValue({
      isLoading: true,
    } as any);

    render(<CompanyDetailsView />);
    expect(screen.getByTestId('splash-screen')).toBeInTheDocument();
  });

  it('should render SplashScreen if the company is not found', () => {
    vi.mocked(useReviewDetails).mockReturnValue({
      isLoading: false,
      company: undefined,
    } as any);

    render(<CompanyDetailsView />);
    expect(screen.getByTestId('splash-screen')).toBeInTheDocument();
  });

  it('should render company details and ReviewActions when status is "in_review"', () => {
    vi.mocked(useReviewDetails).mockReturnValue({
      isLoading: false,
      company: mockCompany,
      status: 'in_review',
      currentAddress: mockCurrentAddress,
    } as any);

    render(<CompanyDetailsView />);

    // Check that all child components are rendered
    expect(screen.getByTestId('company-details-toolbar')).toHaveTextContent(
      'Test Company LLC - in_review'
    );
    expect(screen.getByTestId('company-header')).toHaveTextContent('Test Company LLC - in_review');
    expect(screen.getByTestId('address-info')).toBeInTheDocument();
    expect(screen.getByTestId('signatures-card')).toBeInTheDocument();
    expect(screen.getByTestId('bank-config')).toBeInTheDocument();
    expect(screen.getByTestId('union-config')).toBeInTheDocument();
    expect(screen.getByTestId('payroll-config')).toBeInTheDocument();

    // Check that ReviewActions is rendered and ReviewStatusBanner is not
    expect(screen.getByTestId('review-actions')).toBeInTheDocument();
    expect(screen.queryByTestId('review-status-banner')).not.toBeInTheDocument();
  });

  it.each(['approved', 'changes_requested'])(
    'should render company details and ReviewStatusBanner when status is "%s"',
    (status) => {
      vi.mocked(useReviewDetails).mockReturnValue({
        isLoading: false,
        company: mockCompany,
        status,
        currentAddress: mockCurrentAddress,
        reviewedAt: '2023-10-10T12:00:00Z',
      } as any);

      render(<CompanyDetailsView />);

      // Check that ReviewStatusBanner is rendered and ReviewActions is not
      expect(screen.queryByTestId('review-actions')).not.toBeInTheDocument();
      const banner = screen.getByTestId('review-status-banner');
      expect(banner).toBeInTheDocument();
      expect(banner).toHaveTextContent(`${status} - 2023-10-10T12:00:00Z`);
    }
  );
});
