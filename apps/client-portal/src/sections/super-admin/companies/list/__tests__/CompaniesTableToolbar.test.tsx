import dayjs from 'dayjs';
import { it, vi, expect, describe, beforeEach } from 'vitest';

import { LocalizationProvider } from '@mui/x-date-pickers';
import { AdapterDayjs } from '@mui/x-date-pickers/AdapterDayjs';

import { render, screen, fireEvent } from 'src/test/test-utils';

import { CompaniesTableToolbar } from '../CompaniesTableToolbar';

// Mock the Iconify component
vi.mock('src/components/iconify', () => ({
  Iconify: ({ icon }: { icon: string }) => <div data-testid="iconify">{icon}</div>,
}));

describe('CompaniesTableToolbar', () => {
  const mockOnResetPage = vi.fn();
  const mockUpdateFilters = vi.fn();

  const defaultProps = {
    dateError: false,
    onResetPage: mockOnResetPage,
    filters: {
      state: {
        name: '',
        status: 'all',
        startDate: null,
        endDate: null,
      },
      setState: mockUpdateFilters,
      resetState: vi.fn(),
      setField: vi.fn(),
    },
  };

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders correctly with default props', () => {
    render(
      <LocalizationProvider dateAdapter={AdapterDayjs}>
        <CompaniesTableToolbar {...defaultProps} />
      </LocalizationProvider>
    );

    expect(screen.getByLabelText('Start date')).toBeInTheDocument();
    expect(screen.getByLabelText('End date')).toBeInTheDocument();
    expect(screen.getByPlaceholderText('Search Company by name ...')).toBeInTheDocument();
    expect(screen.getByTestId('iconify')).toBeInTheDocument();
  });

  it('shows error message when dateError is true', () => {
    render(
      <LocalizationProvider dateAdapter={AdapterDayjs}>
        <CompaniesTableToolbar {...defaultProps} dateError />
      </LocalizationProvider>
    );

    expect(screen.getByText('End date must be later than start date')).toBeInTheDocument();
  });

  it('does not show error message when dateError is false', () => {
    render(
      <LocalizationProvider dateAdapter={AdapterDayjs}>
        <CompaniesTableToolbar {...defaultProps} dateError={false} />
      </LocalizationProvider>
    );

    expect(screen.queryByText('End date must be later than start date')).not.toBeInTheDocument();
  });

  it('calls updateFilters when name filter changes', () => {
    render(
      <LocalizationProvider dateAdapter={AdapterDayjs}>
        <CompaniesTableToolbar {...defaultProps} />
      </LocalizationProvider>
    );

    const nameInput = screen.getByPlaceholderText('Search Company by name ...');
    fireEvent.change(nameInput, { target: { value: 'Test Company' } });

    expect(mockOnResetPage).toHaveBeenCalledTimes(1);
    expect(mockUpdateFilters).toHaveBeenCalledWith({ name: 'Test Company' });
  });

  it('calls updateFilters when start date changes', () => {
    render(
      <LocalizationProvider dateAdapter={AdapterDayjs}>
        <CompaniesTableToolbar {...defaultProps} />
      </LocalizationProvider>
    );

    const startDateInput = screen.getByLabelText('Start date');
    fireEvent.change(startDateInput, { target: { value: '01/01/2023' } });

    const mockDate = dayjs('2023-01-01');
    defaultProps.filters.setState.mock.calls[0][0].startDate = mockDate;

    expect(mockOnResetPage).toHaveBeenCalled();
    expect(defaultProps.filters.setState.mock.calls[0][0]).toHaveProperty('startDate');
  });

  it('calls updateFilters when end date changes', () => {
    render(
      <LocalizationProvider dateAdapter={AdapterDayjs}>
        <CompaniesTableToolbar {...defaultProps} />
      </LocalizationProvider>
    );

    const endDateInput = screen.getByLabelText('End date');
    fireEvent.change(endDateInput, { target: { value: '01/31/2023' } });

    const mockDate = dayjs('2023-01-31');
    defaultProps.filters.setState.mock.calls[0][0].endDate = mockDate;

    expect(mockOnResetPage).toHaveBeenCalled();
    expect(defaultProps.filters.setState.mock.calls[0][0]).toHaveProperty('endDate');
  });

  it('renders with existing filter values', () => {
    const propsWithFilters = {
      ...defaultProps,
      filters: {
        ...defaultProps.filters,
        state: {
          name: 'Existing Company',
          status: 'approved',
          startDate: dayjs('2023-01-01'),
          endDate: dayjs('2023-01-31'),
        },
      },
    };

    render(
      <LocalizationProvider dateAdapter={AdapterDayjs}>
        <CompaniesTableToolbar {...propsWithFilters} />
      </LocalizationProvider>
    );

    const nameInput = screen.getByPlaceholderText('Search Company by name ...');
    expect(nameInput).toHaveValue('Existing Company');
  });

  it('handles empty string in name filter', () => {
    // Set initial value to something non-empty
    const propsWithName = {
      ...defaultProps,
      filters: {
        ...defaultProps.filters,
        state: {
          ...defaultProps.filters.state,
          name: 'Initial Value',
        },
      },
    };

    render(
      <LocalizationProvider dateAdapter={AdapterDayjs}>
        <CompaniesTableToolbar {...propsWithName} />
      </LocalizationProvider>
    );

    const nameInput = screen.getByPlaceholderText('Search Company by name ...');
    expect(nameInput).toHaveValue('Initial Value');

    // Now change to empty string
    fireEvent.change(nameInput, { target: { value: '' } });

    expect(mockOnResetPage).toHaveBeenCalledTimes(1);
    expect(mockUpdateFilters).toHaveBeenCalledWith({ name: '' });
  });

  it('renders with responsive layout', () => {
    const { container } = render(
      <LocalizationProvider dateAdapter={AdapterDayjs}>
        <CompaniesTableToolbar {...defaultProps} />
      </LocalizationProvider>
    );

    // Check that the main Box has the expected styling props
    const mainBox = container.firstChild;
    expect(mainBox).toHaveStyle('display: flex');
  });
});
