import { it, vi, expect, describe, beforeEach } from 'vitest';

import { render, screen, fireEvent } from 'src/test/test-utils';

import { CompanyDetailsToolbar } from '../CompanyDetailsToolbar';

// Mock dependencies
const mockRouterBack = vi.fn();
vi.mock('src/routes/hooks', () => ({
  useRouter: () => ({
    back: mockRouterBack,
  }),
}));

vi.mock('src/components/iconify', () => ({
  Iconify: ({ icon }: { icon: string }) => <div data-testid="iconify">{icon}</div>,
}));

vi.mock('src/components/label', () => ({
  // We need to pass the props through to be able to test them
  Label: ({
    children,
    color,
    variant,
  }: {
    children: React.ReactNode;
    color: string;
    variant: string;
  }) => (
    <span data-testid="label" data-color={color} data-variant={variant}>
      {children}
    </span>
  ),
}));

describe('CompanyDetailsToolbar', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('should render the back button', () => {
    render(<CompanyDetailsToolbar status="in_review" onStartReview={() => {}} />);

    expect(screen.getByText('Back')).toBeInTheDocument();
    expect(screen.getByRole('button')).toBeInTheDocument();
  });

  it('should call router.back() when the back button is clicked', () => {
    render(<CompanyDetailsToolbar status="approved" onStartReview={() => {}} />);

    const backButton = screen.getByRole('button');
    fireEvent.click(backButton);

    expect(mockRouterBack).toHaveBeenCalledTimes(1);
  });

  it('should show start review button when status is "submitted"', () => {
    render(<CompanyDetailsToolbar status="submitted" onStartReview={() => {}} />);

    expect(screen.getByText('Start Review')).toBeInTheDocument();
  });

  it('should not show start review button when status is not "submitted"', () => {
    render(<CompanyDetailsToolbar status="approved" onStartReview={() => {}} />);

    expect(screen.queryByText('Start Review')).not.toBeInTheDocument();
  });
});
