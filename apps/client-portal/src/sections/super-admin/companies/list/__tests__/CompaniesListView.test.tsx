import type { ReactNode, SyntheticEvent } from 'react';

import { it, vi, expect, describe } from 'vitest';

import { render, screen } from 'src/test/test-utils';

import CompaniesListView from '../CompaniesListView';

// Mock format-time utilities
vi.mock('src/utils/format-time', () => ({
  fIsAfter: vi.fn().mockReturnValue(false),
  fIsBetween: vi.fn().mockReturnValue(true),
}));

// Mock the API hooks
vi.mock('src/pages/super-admin/companies/api', () => ({
  default: {
    reducerPath: 'reviewAPi',
    reducer: (state = {}) => state,
    middleware: () => (next: any) => (action: any) => next(action),
  },
  useListCompaniesQuery: () => ({
    data: {
      data: {
        company_reviews: [
          {
            company: {
              id: 1,
              name: 'Test Company 1',
              code: 'TC001',
              company_type: 'Corporation',
            },
            status: 'in_review',
            submitted_at: '2023-01-01',
            reviewed_at: null,
          },
          {
            company: {
              id: 2,
              name: 'Test Company 2',
              code: 'TC002',
              company_type: 'LLC',
            },
            status: 'approved',
            submitted_at: '2023-01-02',
            reviewed_at: '2023-01-15',
          },
          {
            company: {
              id: 3,
              name: 'Test Company 3',
              code: 'TC003',
              company_type: 'Partnership',
            },
            status: 'changes_requested',
            submitted_at: '2023-01-03',
            reviewed_at: '2023-01-16',
          },
        ],
      },
    },
  }),
}));

vi.mock('src/pages/common/companies/api', () => ({
  default: {
    reducerPath: 'companies_api',
    reducer: (state = {}) => state,
    middleware: () => (next: any) => (action: any) => next(action),
  },
  useListCompaniesQuery: () => ({
    data: {
      data: {
        companies: [],
      },
    },
  }),
}));

// Mock the table components
vi.mock('src/components/table', () => ({
  useTable: () => ({
    page: 0,
    order: 'asc',
    orderBy: 'name',
    rowsPerPage: 5,
    selected: [],
    onChangePage: vi.fn(),
    onChangeRowsPerPage: vi.fn(),
    onResetPage: vi.fn(),
  }),
  TableNoData: ({ notFound }: { notFound: boolean }) => (notFound ? <div>No data</div> : null),
  getComparator: () => () => 0,
  TableHeadCustom: ({ headCells }: { headCells?: Array<any> }) => (
    <thead data-testid="table-head" />
  ),
  TablePaginationCustom: () => <div data-testid="table-pagination" />,
}));

// Mock the child components
vi.mock('../CompaniesTableRow', () => ({
  __esModule: true,
  default: ({ row }: { row: { id: number; name: string } }) => (
    <tr data-testid={`company-row-${row.id}`}>{row.name}</tr>
  ),
}));

vi.mock('../CompaniesTableToolbar', () => ({
  CompaniesTableToolbar: () => <div data-testid="companies-table-toolbar" />,
}));

vi.mock('../CompaniesTableFilterResult', () => ({
  CompaniesTableFiltersResult: () => <div data-testid="companies-table-filter-result" />,
}));

// Mock MUI components
vi.mock('@mui/material', async () => {
  const actual = await vi.importActual('@mui/material');
  return {
    ...actual,
    Box: ({ children, ...props }: { children?: ReactNode }) => (
      <div data-testid="mui-box" {...props}>
        {children}
      </div>
    ),
    Card: ({ children, ...props }: { children?: ReactNode }) => (
      <div data-testid="mui-card" {...props}>
        {children}
      </div>
    ),
    Tab: ({
      children,
      label,
      value,
      ...props
    }: {
      children?: ReactNode;
      label: string;
      value: string;
    }) => (
      <button data-testid={`tab-${label}`} data-value={value} {...props}>
        {label}
      </button>
    ),
    Tabs: ({
      children,
      onChange,
      value,
      ...props
    }: {
      children: ReactNode;
      onChange: (event: SyntheticEvent, newValue: string) => void;
      value: string;
    }) => (
      <div data-testid="mui-tabs" data-value={value} {...props}>
        {children}
      </div>
    ),
    Table: ({ children, ...props }: { children?: ReactNode }) => (
      <table data-testid="mui-table" {...props}>
        {children}
      </table>
    ),
    TableBody: ({ children, ...props }: { children?: ReactNode }) => (
      <tbody data-testid="mui-table-body" {...props}>
        {children}
      </tbody>
    ),
  };
});

// Mock useSetState hook with default values
vi.mock('minimal-shared/hooks', () => {
  const defaultState = {
    name: '',
    status: 'all',
    startDate: null,
    endDate: null,
  };

  return {
    useSetState: () => ({
      state: defaultState,
      setState: vi.fn(),
      resetState: vi.fn(),
      setField: vi.fn(),
    }),
    useLocalStorage: () => [null, vi.fn()],
  };
});

// Mock auth context
vi.mock('src/auth/hooks/use-auth-context', () => ({
  useAuthContext: () => ({
    user: {
      user: { id: 1 },
    },
  }),
}));

// Mock notification cable hook
vi.mock('src/hooks/useNotificationCable', () => ({
  __esModule: true,
  default: vi.fn(),
}));

// Mock settings context
vi.mock('src/components/settings', () => ({
  useSettingsContext: () => ({
    state: {
      direction: 'ltr',
    },
  }),
  SettingsProvider: ({ children }: { children: ReactNode }) => <div>{children}</div>,
  defaultSettings: {
    direction: 'ltr',
  },
}));

// Mock locales
vi.mock('src/locales', () => ({
  useTranslate: () => ({
    currentLang: {
      systemValue: 'en',
    },
  }),
}));

describe('CompaniesListView', () => {
  it('renders companies list with tabs', () => {
    render(<CompaniesListView />);

    expect(screen.getByTestId('tab-All')).toBeInTheDocument();
    expect(screen.getByTestId('tab-Draft')).toBeInTheDocument();
    expect(screen.getByTestId('tab-Submitted')).toBeInTheDocument();
    expect(screen.getByTestId('tab-In Review')).toBeInTheDocument();
    expect(screen.getByTestId('tab-Approved')).toBeInTheDocument();
    expect(screen.getByTestId('tab-Changes Requested')).toBeInTheDocument();

    expect(screen.getByTestId('companies-table-toolbar')).toBeInTheDocument();

    expect(screen.getByTestId('table-head')).toBeInTheDocument();
    expect(screen.getByTestId('table-pagination')).toBeInTheDocument();

    expect(screen.getByTestId('mui-box')).toBeInTheDocument();
    expect(screen.getByTestId('mui-card')).toBeInTheDocument();
    expect(screen.getByTestId('mui-table')).toBeInTheDocument();
    expect(screen.getByTestId('mui-table-body')).toBeInTheDocument();
  });

  it('renders with mocked data', () => {
    render(<CompaniesListView />);

    expect(screen.getByTestId('mui-table-body')).toBeInTheDocument();
  });
});
