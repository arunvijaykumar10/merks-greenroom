import type { FillingStatus } from 'src/pages/common/companies/types';

import { it, vi, expect, describe } from 'vitest';

import { render, screen } from 'src/test/test-utils';

import { BankConfig } from '../BankConfig';

// Mock child components and utils to isolate the BankConfig component
vi.mock('src/components/iconify', () => ({
  Iconify: ({ icon }: { icon: string }) => <div data-testid="iconify">{icon}</div>,
}));

vi.mock('../utils', () => ({
  getColor: (status: string) => {
    if (status === 'approved') return 'success';
    if (status === 'changes_requested') return 'warning';
    return 'default';
  },
}));

describe('BankConfig', () => {
  const mockBankConfigAuthorized = {
    authorized: true,
    bank_name: 'Test Bank Inc.',
    account_type: 'Checking',
    account_number: '****1234',
    routing_number_ach: '123456789',
    routing_number_wire: '987654321',
    active: true,
    filling_status: 'complete' as FillingStatus,
  };

  const mockBankConfigUnauthorized = {
    authorized: false,
    bank_name: 'Unverified Bank',
    account_type: 'Savings',
    account_number: '****5678',
    routing_number_ach: '111222333',
    routing_number_wire: '444555666',
    active: false,
    filling_status: 'incomplete' as FillingStatus,
  };

  it('should render all details for an authorized and active bank account', () => {
    render(<BankConfig bankConfig={mockBankConfigAuthorized} />);

    // Header and Title
    expect(screen.getByText('Banking Details')).toBeInTheDocument();
    expect(screen.getByText('Completed')).toBeInTheDocument();
    expect(screen.getByText('Active')).toBeInTheDocument();

    // Authorization Chip and Tooltip
    const authChip = screen.getByText('Authorized');
    expect(authChip).toBeInTheDocument();
    const authIcon = screen
      .getAllByTestId('iconify')
      .find((icon) => icon.textContent === 'mdi:check-circle');
    expect(authIcon).toBeInTheDocument();

    // Bank Details
    expect(screen.getByText('Bank Name')).toBeInTheDocument();
    expect(screen.getByText('Test Bank Inc.')).toBeInTheDocument();
    expect(screen.getByText('Account Type')).toBeInTheDocument();
    expect(screen.getByText('Checking')).toBeInTheDocument();
    expect(screen.getByText('Account Number')).toBeInTheDocument();
    expect(screen.getByText('****1234')).toBeInTheDocument();
    expect(screen.getByText('ACH Routing')).toBeInTheDocument();
    expect(screen.getByText('123456789')).toBeInTheDocument();
    expect(screen.getByText('Wire Routing')).toBeInTheDocument();
    expect(screen.getByText('987654321')).toBeInTheDocument();

    // No additional status chips expected
  });

  it('should render details for an unauthorized and inactive bank account', () => {
    render(<BankConfig bankConfig={mockBankConfigUnauthorized} />);

    // Check status labels
    expect(screen.getByText('Not Started')).toBeInTheDocument();
    expect(screen.getByText('Inactive')).toBeInTheDocument();

    // Authorization Chip and Tooltip
    const unauthChip = screen.getByText('Unauthorized');
    expect(unauthChip).toBeInTheDocument();
    const unauthIcon = screen
      .getAllByTestId('iconify')
      .find((icon) => icon.textContent === 'mdi:alert-circle');
    expect(unauthIcon).toBeInTheDocument();

    // Bank Details
    expect(screen.getByText('Unverified Bank')).toBeInTheDocument();
    expect(screen.getByText('Savings')).toBeInTheDocument();
    expect(screen.getByText('****5678')).toBeInTheDocument();

    // No additional status chips expected
  });

  it('should render fallback text when bankConfig is not provided', () => {
    render(<BankConfig bankConfig={undefined} />);

    expect(screen.getByText('Banking Details')).toBeInTheDocument();
    expect(screen.getByText('Not Started')).toBeInTheDocument();
    expect(screen.getByText('Inactive')).toBeInTheDocument();

    // Should show alert for missing config
    expect(screen.getByText('Bank Details not Configured')).toBeInTheDocument();

    // Should not show any bank details
    expect(screen.queryByText('Test Bank Inc.')).not.toBeInTheDocument();
    expect(screen.queryByText('Authorized')).not.toBeInTheDocument();
    expect(screen.queryByText('Unauthorized')).not.toBeInTheDocument();
  });
});
