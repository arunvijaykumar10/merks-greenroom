import type { Company } from 'src/pages/common/companies/types';

import { it, vi, expect, describe, beforeEach } from 'vitest';

import { useCompany } from 'src/hooks';
import { render, screen, mockAuthValue } from 'src/test/test-utils';
import {
  useUpdateMutation,
  useCreatePayrollConfigMutation,
  useUpdatePayrollConfigMutation,
} from 'src/pages/common/companies/api';

import { useAuthContext } from 'src/auth/hooks';

import { CompanyDetailsForm } from '../CompanyDetailsForm';

// Mocks
vi.mock('src/hooks', () => ({
  useCompany: vi.fn(),
}));
vi.mock('src/pages/common/companies/api', () => ({
  default: {
    reducerPath: 'companies_api',
    reducer: (state = {}) => state,
    middleware: () => (next: any) => (action: any) => next(action),
  },
  useUpdateMutation: vi.fn(),
  useCreatePayrollConfigMutation: vi.fn(),
  useUpdatePayrollConfigMutation: vi.fn(),
}));
vi.mock('src/auth/hooks', () => ({ useAuthContext: vi.fn() }));
vi.mock('../CompanyDetailsContent', () => ({
  CompanyDetailsContent: ({ isViewMode }: { isViewMode: boolean }) => (
    <div data-testid="company-details-content">
      Company Details Content - View Mode: {isViewMode.toString()}
    </div>
  ),
}));
const mockHandleSubmit = vi.fn();
vi.mock('react-hook-form', async () => {
  const original = await vi.importActual<any>('react-hook-form');
  return {
    ...original,
    useForm: () => ({ handleSubmit: mockHandleSubmit }),
    FormProvider: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
  };
});
vi.mock('./validation', () => ({ companyDetailsSchema: {} }));
vi.mock('./defaultValues', () => ({
  getCompanyDetailsDefaultValues: vi.fn(() => ({})),
}));

const mockUseCompany = vi.mocked(useCompany);
const mockUseAuthContext = vi.mocked(useAuthContext);
const mockUseUpdateMutation = vi.mocked(useUpdateMutation);
const mockUseCreatePayrollConfigMutation = vi.mocked(useCreatePayrollConfigMutation);
const mockUseUpdatePayrollConfigMutation = vi.mocked(useUpdatePayrollConfigMutation);

const mockCompany: Company = {
  id: 123,
  name: 'Test Company',
  code: 'TEST',
  company_type: 'LLC',
  fein: '123456789',
  phone: '555-1234',
  signature_type: 'single',
  has_class_codes: false,
  bank_config: {
    id: 456,
    bank_name: 'Test Bank',
    account_number: '123456789',
    routing_number_ach: '123456789',
    routing_number_wire: '987654321',
    account_type: 'checking',
    authorized: true,
    approved: true,
    active: true,
  },
  onboarded: false,
  created_at: '2023-01-01T00:00:00Z',
  updated_at: '2023-01-02T00:00:00Z',
  signature_url: 'https://example.com/signature.png',
  secondary_signature_url: 'https://example.com/secondary-signature.png',
  approved: true,
  payroll_config: {
    id: 456,
    frequency: 'weekly',
    period: 'weekly',
    start_date: '2024-01-01',
    check_start_number: 1001,
    approved: true,
    filling_status: 'complete',
  },
  addresses: [
    {
      id: 1,
      address_type: 'office',
      address_line_1: '123 Main St',
      address_line_2: '',
      city: 'New York',
      state: 'NY',
      zip_code: '10001',
      country: 'USA',
      active_from: '2023-01-01T00:00:00Z',
      active_until: null,
    },
  ],
};

const mockFormData = {
  entityName: 'Test Company',
  entityType: 'LLC',
  fein: '123456789',
  phoneNumber: '555-1234',
  addressLine1: '123 Main St',
  addressLine2: 'Suite 100',
  city: 'New York',
  state: 'NY',
  zipCode: '10001',
  payFrequency: 'weekly',
  payPeriod: 'current',
  payScheduleStart: '2024-01-01',
  checkNumber: 1001,
};

const getMockCompanyResponse = (company?: Company) => ({
  company,
  error: undefined,
  isLoading: false,
  isError: false,
  refetchCompany: vi.fn(),
});

describe('CompanyDetailsForm', () => {
  const mockOnSubmit = vi.fn();
  const mockUpdateCompany = vi.fn();
  const mockCreatePayrollConfig = vi.fn();
  const mockUpdatePayrollConfig = vi.fn();

  const mockAuthContext = {
    ...mockAuthValue,
    user: { last_accessed_company: { id: 123 } },
    authenticated: true,
    unauthenticated: false,
  };

  beforeEach(() => {
    vi.clearAllMocks();
    mockUseAuthContext.mockReturnValue(mockAuthContext);
    mockUseCompany.mockReturnValue(getMockCompanyResponse(mockCompany));
    mockUseUpdateMutation.mockReturnValue([
      mockUpdateCompany,
      { isLoading: false, reset: vi.fn() },
    ]);
    mockUseCreatePayrollConfigMutation.mockReturnValue([
      mockCreatePayrollConfig,
      { isLoading: false, reset: vi.fn() },
    ]);
    mockUseUpdatePayrollConfigMutation.mockReturnValue([
      mockUpdatePayrollConfig,
      { isLoading: false, reset: vi.fn() },
    ]);
  });

  it('renders form in view mode', () => {
    render(<CompanyDetailsForm onClose={mockOnSubmit} isViewMode />);
    expect(screen.getByTestId('company-details-content')).toBeInTheDocument();
    expect(screen.getByText('Company Details Content - View Mode: true')).toBeInTheDocument();
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
  });

  it('renders form in edit mode with save button', () => {
    render(<CompanyDetailsForm onClose={mockOnSubmit} isViewMode={false} />);
    expect(screen.getByRole('button', { name: 'Save' })).toBeInTheDocument();
  });

  it('renders form in create mode with submit button', () => {
    render(<CompanyDetailsForm onClose={mockOnSubmit} isViewMode={false} />);
    expect(screen.getByRole('button', { name: 'Save' })).toBeInTheDocument();
  });

  it('handles company without payroll config', async () => {
    mockUseCompany.mockReturnValue(
      getMockCompanyResponse({ ...mockCompany, payroll_config: undefined })
    );
    render(<CompanyDetailsForm onClose={mockOnSubmit} isViewMode={false} />);
    expect(screen.getByTestId('company-details-content')).toBeInTheDocument();
  });

  it('handles user without a company', () => {
    mockUseAuthContext.mockReturnValue({
      ...mockAuthContext,
      user: { last_accessed_company: null },
    });
    mockUseCompany.mockReturnValue(getMockCompanyResponse());
    render(<CompanyDetailsForm onClose={mockOnSubmit} isViewMode={false} />);
    expect(screen.getByTestId('company-details-content')).toBeInTheDocument();
  });

  it('triggers form submission logic', async () => {
    let handler: any;
    mockHandleSubmit.mockImplementation((fn) => {
      handler = fn;
      return () => fn(mockFormData);
    });

    render(<CompanyDetailsForm onClose={mockOnSubmit} isViewMode={false} />);
    await handler(mockFormData);

    expect(mockUpdateCompany).toHaveBeenCalled();
    expect(mockUpdatePayrollConfig).toHaveBeenCalled();
    expect(mockOnSubmit).toHaveBeenCalled();
  });

  it('creates payroll config if not present', async () => {
    mockUseCompany.mockReturnValue(
      getMockCompanyResponse({ ...mockCompany, payroll_config: undefined })
    );

    let handler: any;
    mockHandleSubmit.mockImplementation((fn) => {
      handler = fn;
      return () => fn(mockFormData);
    });

    render(<CompanyDetailsForm onClose={mockOnSubmit} isViewMode={false} />);
    await handler(mockFormData);

    expect(mockUpdateCompany).toHaveBeenCalled();
    expect(mockCreatePayrollConfig).toHaveBeenCalled();
    expect(mockOnSubmit).toHaveBeenCalled();
  });
});
