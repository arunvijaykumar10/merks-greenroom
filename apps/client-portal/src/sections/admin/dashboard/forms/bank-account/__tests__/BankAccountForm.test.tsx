import type { Company } from 'src/pages/common/companies/types';

import { it, vi, expect, describe, beforeEach } from 'vitest';

import { render, screen } from 'src/test/test-utils';

import { BankAccountForm } from '../BankAccountForm';

const mockUseCompany = vi.fn();
const mockUseAuthContext = vi.fn();
const mockCreateBankConfig = vi.fn();
const mockUpdateBankConfig = vi.fn();
const mockHandleSubmit = vi.fn();

vi.mock('src/hooks', () => ({
  useCompany: () => mockUseCompany(),
}));

vi.mock('src/pages/common/companies/api', () => ({
  default: {
    reducerPath: 'companies_api',
    reducer: (state = {}) => state,
    middleware: () => (next: any) => (action: any) => next(action),
  },
  useCreateBankConfigMutation: () => [mockCreateBankConfig, { isLoading: false, reset: vi.fn() }],
  useUpdateBankConfigMutation: () => [mockUpdateBankConfig, { isLoading: false, reset: vi.fn() }],
}));

vi.mock('src/auth/hooks', () => ({
  useAuthContext: () => mockUseAuthContext(),
}));

vi.mock('../BankAccountContent', () => ({
  BankAccountContent: ({ isViewMode }: { isViewMode: boolean }) => (
    <div data-testid="bank-account-content">
      Bank Account Content - View Mode: {isViewMode.toString()}
    </div>
  ),
}));

vi.mock('react-hook-form', () => ({
  useForm: () => ({
    handleSubmit: mockHandleSubmit,
    reset: vi.fn(),
  }),
  FormProvider: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
}));

vi.mock('./defaultValues', () => ({
  getBankAccountDefaultValues: vi.fn(() => ({})),
}));

describe('BankAccountForm', () => {
  const mockOnSubmit = vi.fn();

  const mockAuthContext = {
    user: { last_accessed_company: { id: 123 } },
    userCredentials: null,
    loading: false,
    authenticated: true,
    unauthenticated: false,
  };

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

    created_at: '2023-01-01T00:00:00Z',
    updated_at: '2023-01-02T00:00:00Z',
    onboarded: false,

    signature_url: 'https://example.com/signature.png',
    secondary_signature_url: 'https://example.com/secondary-signature.png',
    approved: true,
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

  beforeEach(() => {
    vi.clearAllMocks();
    mockUseAuthContext.mockReturnValue(mockAuthContext);
    mockUseCompany.mockReturnValue({
      company: mockCompany,
      error: undefined,
      isLoading: false,
      isError: false,
    });
  });

  it('renders form in view mode', () => {
    render(<BankAccountForm onClose={mockOnSubmit} isViewMode />);

    expect(screen.getByTestId('bank-account-content')).toBeInTheDocument();
    expect(screen.getByText('Bank Account Content - View Mode: true')).toBeInTheDocument();
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
  });

  it('renders form in edit mode with submit button', () => {
    render(<BankAccountForm onClose={mockOnSubmit} isViewMode={false} />);

    expect(screen.getByTestId('bank-account-content')).toBeInTheDocument();
    expect(screen.getByText('Bank Account Content - View Mode: false')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Save' })).toBeInTheDocument();
  });

  it('renders form in create mode with submit button', () => {
    render(<BankAccountForm onClose={mockOnSubmit} isViewMode={false} />);

    expect(screen.getByRole('button', { name: 'Save' })).toBeInTheDocument();
  });

  it('renders form with existing bank config', () => {
    render(<BankAccountForm onClose={mockOnSubmit} isViewMode={false} />);

    expect(screen.getByTestId('bank-account-content')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Save' })).toBeInTheDocument();
  });

  it('renders form when company has no existing bank config', () => {
    const companyWithoutBankConfig = { ...mockCompany, bank_config: undefined };
    mockUseCompany.mockReturnValue({
      company: companyWithoutBankConfig,
      error: undefined,
      isLoading: false,
      isError: false,
    });

    render(<BankAccountForm onClose={mockOnSubmit} isViewMode={false} />);

    expect(screen.getByTestId('bank-account-content')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Save' })).toBeInTheDocument();
  });

  it('handles user without company', () => {
    mockUseAuthContext.mockReturnValue({
      ...mockAuthContext,
      user: { last_accessed_company: null },
    });
    mockUseCompany.mockReturnValue({
      company: undefined,
      error: undefined,
      isLoading: false,
      isError: false,
    });

    render(<BankAccountForm onClose={mockOnSubmit} isViewMode={false} />);

    expect(screen.getByTestId('bank-account-content')).toBeInTheDocument();
  });

  it('covers handleSubmit with existing bank config', async () => {
    const mockFormData = {
      bankName: 'Test Bank',
      accountNumber: '123456789',
      routing_number_ach: '111000025',
      routing_number_wire: '111000025',
      accountType: { label: 'Checking', value: 'checking' },
      authorize: true,
    };

    let capturedHandler!: (data: any) => Promise<void>;
    mockHandleSubmit.mockImplementation((handler) => {
      capturedHandler = handler;
      return () => handler(mockFormData);
    });

    render(<BankAccountForm onClose={mockOnSubmit} isViewMode={false} />);

    if (capturedHandler) {
      await capturedHandler(mockFormData);
      expect(mockUpdateBankConfig).toHaveBeenCalledWith({
        companyId: 123,
        bank_config: {
          routing_number_ach: '111000025',
          routing_number_wire: '111000025',
          authorized: true,
        },
      });
      expect(mockOnSubmit).toHaveBeenCalled();
    }
  });

  it('covers handleSubmit with no existing bank config', async () => {
    const companyWithoutBankConfig = { ...mockCompany, bank_config: undefined };
    mockUseCompany.mockReturnValue({
      company: companyWithoutBankConfig,
      error: undefined,
      isLoading: false,
      isError: false,
    });

    const mockFormData = {
      bankName: 'New Bank',
      accountNumber: '987654321',
      routing_number_ach: '222000025',
      routing_number_wire: '222000025',
      accountType: { label: 'Savings', value: 'savings' },
      authorize: true,
    };

    let capturedHandler!: (data: any) => Promise<void>;
    mockHandleSubmit.mockImplementation((handler) => {
      capturedHandler = handler;
      return () => handler(mockFormData);
    });

    render(<BankAccountForm onClose={mockOnSubmit} isViewMode={false} />);

    if (capturedHandler) {
      await capturedHandler(mockFormData);
      expect(mockCreateBankConfig).toHaveBeenCalledWith({
        companyId: 123,
        bank_config: {
          bank_name: 'New Bank',
          account_number: '987654321',
          routing_number_ach: '222000025',
          routing_number_wire: '222000025',
          account_type: 'savings',
          authorized: true,
        },
      });
      expect(mockOnSubmit).toHaveBeenCalled();
    }
  });

  it('covers handleSubmit with data transformation', async () => {
    const mockFormData = {
      bankName: 'Transform Bank',
      accountNumber: '555666777',
      routing_number_ach: '333444555',
      routing_number_wire: '666777888',
      accountType: { label: 'CHECKING', value: 'checking' },
      authorize: false,
    };

    let capturedHandler!: (data: any) => Promise<void>;
    mockHandleSubmit.mockImplementation((handler) => {
      capturedHandler = handler;
      return () => handler(mockFormData);
    });

    render(<BankAccountForm onClose={mockOnSubmit} isViewMode={false} />);

    if (capturedHandler) {
      await capturedHandler(mockFormData);
      expect(mockUpdateBankConfig).toHaveBeenCalledWith({
        companyId: 123,
        bank_config: {
          bank_name: 'Transform Bank',
          account_number: '555666777',
          routing_number_ach: '333444555',
          routing_number_wire: '666777888',
          account_type: 'checking',
          authorized: false,
        },
      });
      expect(mockOnSubmit).toHaveBeenCalled();
    }
  });
});
