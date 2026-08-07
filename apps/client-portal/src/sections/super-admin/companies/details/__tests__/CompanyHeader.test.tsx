import { it, vi, expect, describe } from 'vitest';

import { render, screen } from 'src/test/test-utils';

import { CompanyHeader } from '../CompanyHeader';

// Mock child components and utilities
vi.mock('src/components/iconify', () => ({
  Iconify: ({ icon }: { icon: string }) => <div data-testid="iconify">{icon}</div>,
}));

vi.mock('../utils', () => ({
  getColor: (status: string) => `${status}-color`,
}));

vi.mock('../InfoCard', () => ({
  InfoCard: ({ label, value }: { label: string; value?: string | number }) => (
    <div data-testid="info-card" data-label={label}>
      {value}
    </div>
  ),
}));

// Mock dayjs to control date formatting output
vi.mock('dayjs', () => ({
  default: (dateString: string) => ({
    format: (formatString: string) => `formatted: ${dateString} with ${formatString}`,
  }),
}));

describe('CompanyHeader', () => {
  const mockCompany = {
    id: 1,
    name: 'Stark Industries',
    code: 'NY-12345',
    fein: '98-7654321',
    has_class_codes: true,
    company_type: 'C-Corp',
    phone: '212-970-4133',
    approved: true,
    onboarded: true,
    addresses: [],
    created_at: '2008-05-02T00:00:00Z',
    updated_at: '2024-01-01T00:00:00Z',
  };

  describe('basic rendering', () => {
    it('should render company information correctly', () => {
      render(<CompanyHeader company={mockCompany} status="approved" isSubmitting={false} />);

      expect(screen.getByText('Stark Industries')).toBeInTheDocument();
      expect(screen.getByText('98-7654321')).toBeInTheDocument();
      expect(screen.getByText('C-Corp')).toBeInTheDocument();
      expect(screen.getByText('212-970-4133')).toBeInTheDocument();
      expect(screen.getByText('NY-12345')).toBeInTheDocument();
    });

    it('should render formatted dates correctly', () => {
      render(<CompanyHeader company={mockCompany} status="approved" isSubmitting={false} />);

      expect(
        screen.getByText('formatted: 2008-05-02T00:00:00Z with MMM DD, YYYY [at] h:mm A')
      ).toBeInTheDocument();
      expect(
        screen.getByText('formatted: 2024-01-01T00:00:00Z with MMM DD, YYYY [at] h:mm A')
      ).toBeInTheDocument();
    });
  });
});
