import type { ReactNode } from 'react';

import dayjs from 'dayjs';
import { it, vi, expect, describe } from 'vitest';

import { render, screen } from 'src/test/test-utils';

import CompaniesTableRow from '../CompaniesTableRow';

vi.mock('src/routes/components', () => ({
  RouterLink: ({ children, ...props }: { children: ReactNode; href: string }) => (
    <a {...props}>{children}</a>
  ),
}));

vi.mock('src/utils/format-time', () => ({
  fDate: () => '01/01/2023',
}));

vi.mock('src/components/label', () => ({
  Label: ({
    children,
    color,
    variant,
  }: {
    children: ReactNode;
    color: string;
    variant: string;
  }) => (
    <span
      className={`MuiLabel-${variant} MuiLabel-color${color.charAt(0).toUpperCase() + color.slice(1)}`}
    >
      {children}
    </span>
  ),
}));

describe('CompaniesTableRow', () => {
  const mockRow = {
    id: 1,
    name: 'Test Company',
    code: 'TC001',
    type: 'Corporation',
    status: 'approved',
    submittedAt: dayjs('2023-01-01'),
    reviewedAt: dayjs('2023-01-15'),
    createdAt: dayjs('2023-01-01'),
    updatedAt: dayjs('2023-01-10'),
  };

  it('renders company row with correct data', () => {
    const { debug } = render(
      <table>
        <tbody>
          <CompaniesTableRow row={mockRow} />
        </tbody>
      </table>
    );

    debug();

    expect(screen.queryByText('Test Company')).toBeInTheDocument();
    expect(screen.queryByText('Corporation')).toBeInTheDocument();
    expect(screen.getAllByText('01/01/2023').length).toBeGreaterThan(0);
    expect(screen.queryByText('Approved')).toBeInTheDocument();
  });

  it('renders correct status label color for approved status', () => {
    const { debug } = render(
      <table>
        <tbody>
          <CompaniesTableRow row={mockRow} />
        </tbody>
      </table>
    );
    debug();

    const statusLabel = screen.queryByText('Approved')?.closest('span');
    expect(statusLabel).toHaveClass('MuiLabel-colorSuccess');
  });

  it('renders correct status label color for in_review status', () => {
    const rowInReview = { ...mockRow, status: 'in_review' };
    render(
      <table>
        <tbody>
          <CompaniesTableRow row={rowInReview} />
        </tbody>
      </table>
    );

    const statusLabel = screen.queryByText('In Review')?.closest('span');
    expect(statusLabel).toHaveClass('MuiLabel-colorInfo');
  });

  it('renders correct status label color for changes_requested status', () => {
    const rejectedRow = { ...mockRow, status: 'changes_requested' };
    render(
      <table>
        <tbody>
          <CompaniesTableRow row={rejectedRow} />
        </tbody>
      </table>
    );

    const statusLabel = screen.queryByText('Changes Requested')?.closest('span');
    expect(statusLabel).toHaveClass('MuiLabel-colorWarning');
  });

  it('renders "-" when reviewedAt is null', () => {
    const notReviewedRow = { ...mockRow, reviewedAt: null };
    render(
      <table>
        <tbody>
          <CompaniesTableRow row={notReviewedRow} />
        </tbody>
      </table>
    );

    expect(screen.queryByText('-')).toBeInTheDocument();
  });
});
