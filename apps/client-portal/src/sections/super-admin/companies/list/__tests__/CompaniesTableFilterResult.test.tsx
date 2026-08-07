import type { ReactNode } from 'react';

import dayjs from 'dayjs';
import React from 'react';
import { it, vi, expect, describe, beforeEach } from 'vitest';

import { render, screen, fireEvent } from 'src/test/test-utils';

import { CompaniesTableFiltersResult } from '../CompaniesTableFilterResult';

// Mock the filters-result component to avoid theme-related errors
vi.mock('src/components/filters-result', () => ({
  chipProps: { size: 'small', variant: 'soft' },
  FiltersBlock: ({
    children,
    isShow,
    label,
  }: {
    children: ReactNode;
    isShow: boolean;
    label?: string;
  }) => {
    if (!isShow) return null;
    return (
      <div>
        {label && <span>{label}</span>}
        {children}
      </div>
    );
  },
  FiltersResult: ({
    children,
    onReset,
    totalResults,
  }: {
    children: ReactNode;
    onReset?: () => void;
    totalResults?: number;
  }) => {
    const hasActiveFilters = React.Children.toArray(children).some(
      (child) => child && React.isValidElement(child) && child.props.isShow
    );

    if (!hasActiveFilters) return null;

    return (
      <div>
        <div>
          <strong>{totalResults}</strong>
          <span> results found</span>
        </div>
        <div>
          {children}
          <button onClick={onReset}>Clear all</button>
        </div>
      </div>
    );
  },
}));

// Mock the date formatting utility
vi.mock('src/utils/format-time', () => ({
  fDateRangeShortLabel: () => 'Jan 1 - Jan 31',
}));

describe('CompaniesTableFiltersResult', () => {
  const mockOnResetPage = vi.fn();
  const mockUpdateFilters = vi.fn();
  const mockResetFilters = vi.fn();

  const defaultProps = {
    totalResults: 10,
    onResetPage: mockOnResetPage,
    sx: {},
    filters: {
      state: {
        name: '',
        status: 'all',
        startDate: null,
        endDate: null,
      },
      setState: mockUpdateFilters,
      resetState: mockResetFilters,
      setField: vi.fn(),
    },
  };

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders nothing when no filters are active', () => {
    const { container } = render(<CompaniesTableFiltersResult {...defaultProps} />);
    expect(container.firstChild).toBeNull();
  });

  it('renders status filter chip when status is not "all"', () => {
    const props = {
      ...defaultProps,
      filters: {
        ...defaultProps.filters,
        state: {
          ...defaultProps.filters.state,
          status: 'approved',
        },
      },
    };

    render(<CompaniesTableFiltersResult {...props} />);

    expect(screen.getByText('Approved')).toBeInTheDocument();
  });

  it('renders keyword filter chip when name is provided', () => {
    const props = {
      ...defaultProps,
      filters: {
        ...defaultProps.filters,
        state: {
          ...defaultProps.filters.state,
          name: 'Test Company',
        },
      },
    };

    render(<CompaniesTableFiltersResult {...props} />);

    expect(screen.getByText('Test Company')).toBeInTheDocument();
  });

  it('renders date filter chip when start and end dates are provided', () => {
    const props = {
      ...defaultProps,
      filters: {
        ...defaultProps.filters,
        state: {
          ...defaultProps.filters.state,
          startDate: dayjs('2023-01-01'),
          endDate: dayjs('2023-01-31'),
        },
      },
    };

    render(<CompaniesTableFiltersResult {...props} />);

    expect(screen.getByText('Jan 1 - Jan 31')).toBeInTheDocument();
  });

  it('calls resetFilters when reset button is clicked', () => {
    const props = {
      ...defaultProps,
      filters: {
        ...defaultProps.filters,
        state: {
          ...defaultProps.filters.state,
          name: 'Test Company',
        },
      },
    };

    render(<CompaniesTableFiltersResult {...props} />);

    const resetButton = screen.getByRole('button', { name: /clear all/i });
    fireEvent.click(resetButton);

    expect(mockOnResetPage).toHaveBeenCalledTimes(1);
    expect(mockResetFilters).toHaveBeenCalledTimes(1);
  });
});
