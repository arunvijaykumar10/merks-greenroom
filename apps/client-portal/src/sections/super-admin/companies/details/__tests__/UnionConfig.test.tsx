import { it, vi, expect, describe } from 'vitest';

import { render, screen } from 'src/test/test-utils';

import { UnionConfig } from '../UnionConfig';

// Mock child components to isolate the component under test
vi.mock('src/components/iconify', () => ({
  Iconify: ({ icon }: { icon: string }) => <div data-testid="iconify">{icon}</div>,
}));

vi.mock('../utils', () => ({
  getColor: (status: string) => 'primary',
}));

describe('UnionConfig', () => {
  const mockUnionConfig = {
    active: true,
    approved: true,
    union_type: 'union' as const,
    union_name: 'Actors Equity Association',
    agreement_type: 'tier_1',
    filling_status: 'complete' as const,
    agreement_type_configuration: {
      employer_id: 'E12345',
      production_title: 'Vitest: The Musical',
    },
  };

  it('should render fallback text when no unionConfig is provided', () => {
    render(<UnionConfig unionConfigs={undefined} />);

    // Header and status chips
    expect(screen.getByText('Union Information')).toBeInTheDocument();
    expect(screen.getByText('Not Started')).toBeInTheDocument();

    // Missing config alert should be shown
    expect(screen.getByText('Union Details not Configured')).toBeInTheDocument();

    // Agreement details should not be rendered
    expect(screen.queryByText('Agreement Details')).not.toBeInTheDocument();
  });

  it('should render basic info for an inactive/non-union configuration', () => {
    const inactiveConfig = {
      active: false,
      union_type: 'non-union' as const,
      filling_status: 'incomplete' as const,
    };
    render(<UnionConfig unionConfigs={[inactiveConfig]} />);

    // Status chips
    expect(screen.getByText('Not Started')).toBeInTheDocument();
    expect(screen.getByText('Non Union')).toBeInTheDocument();

    // Should not show active chip since active is false
    expect(screen.queryByText('Active')).not.toBeInTheDocument();

    // Agreement details should not be rendered
    expect(screen.queryByText('Agreement Details')).not.toBeInTheDocument();
  });

  it('should render all details when a full unionConfig is provided', () => {
    render(<UnionConfig unionConfigs={[mockUnionConfig]} />);

    // Header and status chips
    expect(screen.getByText('Union Information')).toBeInTheDocument();
    expect(screen.getByText('Completed')).toBeInTheDocument();
    expect(screen.getByText('Active')).toBeInTheDocument();

    // Main union info
    expect(screen.getByText('Union')).toBeInTheDocument();
    expect(screen.getByText('Actors Equity Association')).toBeInTheDocument();
    expect(screen.getByText('Tier 1')).toBeInTheDocument(); // startCase converts 'tier_1' to 'Tier 1'

    // Agreement details section
    expect(screen.getByText('Agreement Details')).toBeInTheDocument();
    expect(screen.getByText('AEA Employer ID')).toBeInTheDocument();
    expect(screen.getByText('E12345')).toBeInTheDocument();
    expect(screen.getByText('Musical or Dramatic')).toBeInTheDocument();
    expect(screen.getByText('Musical')).toBeInTheDocument();
    expect(screen.getByText('AEA Production Title')).toBeInTheDocument();
    expect(screen.getByText('Vitest: The Musical')).toBeInTheDocument();
  });

  it('should render only provided agreement details', () => {
    const partialAgreementConfig = {
      ...mockUnionConfig,
      agreement_type_configuration: {
        employer_id: 'E12345',
        // production_title is missing
      },
    };
    render(<UnionConfig unionConfigs={[partialAgreementConfig]} />);

    // Agreement details section should be visible
    expect(screen.getByText('Agreement Details')).toBeInTheDocument();

    // Check for the provided value
    expect(screen.getByText('AEA Employer ID')).toBeInTheDocument();
    expect(screen.getByText('E12345')).toBeInTheDocument();

    // Missing fields should not be rendered
    expect(screen.queryByText('AEA Production Title')).not.toBeInTheDocument();
    expect(screen.queryByText('Musical or Dramatic')).not.toBeInTheDocument();
  });

  it('should render correct status chip colors and text', () => {
    const configWithDifferentStatus = {
      ...mockUnionConfig,
      filling_status: 'incomplete' as const,
      active: false,
      approved: false,
      agreement_type_configuration: {
        employer_id: 'E12345',
        production_title: 'Vitest: The Musical',
      },
    };
    render(<UnionConfig unionConfigs={[configWithDifferentStatus]} />);

    expect(screen.getByText('Not Started')).toBeInTheDocument();
    expect(screen.queryByText('Active')).not.toBeInTheDocument();
    expect(screen.getByText('Inactive')).toBeInTheDocument();
  });
});
