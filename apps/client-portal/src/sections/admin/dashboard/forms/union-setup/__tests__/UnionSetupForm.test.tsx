import type { Company } from 'src/pages/common/companies/types';

import { it, vi, expect, describe, beforeEach } from 'vitest';

import { render, screen, mockAuthValue } from 'src/test/test-utils';

import { UnionSetupForm } from '../UnionSetupForm';

vi.mock('src/hooks', () => ({
  useCompany: vi.fn(),
}));

vi.mock('src/pages/common/companies/api', () => ({
  default: {
    reducerPath: 'companies_api',
    reducer: (state = {}) => state,
    middleware: () => (next: any) => (action: any) => next(action),
  },
  useCreateUnionConfigMutation: vi.fn(),
  useUpdateUnionConfigMutation: vi.fn(),
}));

vi.mock('src/auth/hooks', () => ({
  useAuthContext: vi.fn(),
}));

vi.mock('../UnionSetupContent', () => ({
  UnionSetupContent: ({ isViewMode }: { isViewMode: boolean }) => (
    <div data-testid="union-setup-content">
      Union Set Up Content - View Mode: {isViewMode.toString()}
    </div>
  ),
}));

// Mock Form component
vi.mock('src/components/hook-form', () => ({
  Form: ({ children, onSubmit }: { children: React.ReactNode; onSubmit: () => void }) => (
    <form data-testid="mock-form" onSubmit={onSubmit}>
      {children}
    </form>
  ),
}));

// Mock react-hook-form
let mockSubmitHandler: ((data: any) => Promise<void>) | null = null;
const mockHandleSubmit = vi.fn((handler) => {
  mockSubmitHandler = handler;
  return vi.fn((e) => {
    e?.preventDefault?.();
    return handler;
  });
});

const mockFormMethods = {
  handleSubmit: mockHandleSubmit,
  formState: { errors: {} },
  control: {},
  register: vi.fn(),
  setValue: vi.fn(),
  getValues: vi.fn(),
  watch: vi.fn(),
  reset: vi.fn(),
};

vi.mock('react-hook-form', () => ({
  useForm: () => mockFormMethods,
  FormProvider: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
}));

vi.mock('@hookform/resolvers/zod', () => ({
  zodResolver: vi.fn(),
}));

vi.mock('./validation', () => ({
  unionSetupSchema: vi.fn(),
}));

vi.mock('./defaultValues', () => ({
  useUnionSetupDefaultValues: vi.fn(() => ({})),
}));

import { useCompany } from 'src/hooks';
import {
  useCreateUnionConfigMutation,
  useUpdateUnionConfigMutation,
} from 'src/pages/common/companies/api';

import { useAuthContext } from 'src/auth/hooks';

const mockUseCompany = vi.mocked(useCompany);
const mockUseAuthContext = vi.mocked(useAuthContext);
const mockUseCreateUnionConfigMutation = vi.mocked(useCreateUnionConfigMutation);
const mockUseUpdateUnionConfigMutation = vi.mocked(useUpdateUnionConfigMutation);

describe('UnionSetupForm', () => {
  const mockOnSubmit = vi.fn();
  const mockCreateUnionConfig = vi.fn();
  const mockUpdateUnionConfig = vi.fn();

  const mockAuthContext = {
    ...mockAuthValue,
    user: { last_accessed_company: { id: 123 } },
    authenticated: true,
    unauthenticated: false,
  };

  const mockCompany = {
    id: 123,
    union_configs: [
      {
        id: 456,
        union_type: 'union',
        active: true,
        union_name: "Actor's Equity Association",
      },
    ],
  } as Company;

  const setupMocks = (company = mockCompany) => {
    mockUseAuthContext.mockReturnValue(mockAuthContext);
    mockUseCompany.mockReturnValue({
      company,
      error: undefined,
      isLoading: false,
      isError: false,
      refetchCompany: vi.fn(),
    });
    mockUseCreateUnionConfigMutation.mockReturnValue([
      mockCreateUnionConfig,
      { isLoading: false, reset: vi.fn() },
    ]);
    mockUseUpdateUnionConfigMutation.mockReturnValue([
      mockUpdateUnionConfig,
      { isLoading: false, reset: vi.fn() },
    ]);
  };

  const executeHandleSubmit = async (formData: Record<string, unknown>) => {
    if (mockSubmitHandler) {
      await mockSubmitHandler(formData);
    }
  };

  const expectUpdateCall = (expectedPayload: any) => {
    expect(mockUpdateUnionConfig).toHaveBeenCalledWith(expectedPayload);
    expect(mockOnSubmit).toHaveBeenCalled();
  };

  const expectCreateCall = (expectedPayload: any) => {
    expect(mockCreateUnionConfig).toHaveBeenCalledWith(expectedPayload);
    expect(mockOnSubmit).toHaveBeenCalled();
  };

  beforeEach(() => {
    vi.clearAllMocks();
    setupMocks();
  });

  it('renders form in view mode', () => {
    render(<UnionSetupForm onClose={mockOnSubmit} isViewMode />);

    expect(screen.getByTestId('union-setup-content')).toBeInTheDocument();
    expect(screen.getByText('Union Set Up Content - View Mode: true')).toBeInTheDocument();
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
  });

  it('renders form in edit mode with save button', () => {
    render(<UnionSetupForm onClose={mockOnSubmit} isViewMode={false} />);

    expect(screen.getByTestId('union-setup-content')).toBeInTheDocument();
    expect(screen.getByText('Union Set Up Content - View Mode: false')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Save' })).toBeInTheDocument();
  });

  it('renders form in create mode with submit button', () => {
    render(<UnionSetupForm onClose={mockOnSubmit} isViewMode={false} />);

    expect(screen.getByRole('button', { name: 'Save' })).toBeInTheDocument();
  });

  it('renders form when company has no union config', () => {
    setupMocks({ ...mockCompany, union_configs: undefined });

    render(<UnionSetupForm onClose={mockOnSubmit} isViewMode={false} />);

    expect(screen.getByTestId('union-setup-content')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Save' })).toBeInTheDocument();
  });

  it('handles user without company', () => {
    mockUseAuthContext.mockReturnValue({
      ...mockAuthContext,
      user: { last_accessed_company: null },
    });

    render(<UnionSetupForm onClose={mockOnSubmit} isViewMode={false} />);

    expect(screen.getByTestId('union-setup-content')).toBeInTheDocument();
  });

  const handleSubmitTests = [
    {
      name: 'covers handleSubmit with union status and existing union config',
      formData: {
        unionStatus: { label: 'Union', value: 'union' },
        union: { label: "Actor's Equity Association", value: "Actor's Equity Association" },
        agreementType: 'Production',
        musicalOrDramatic: { label: 'Musical', value: 'Musical' },
        aeaEmployerId: 'AEA123',
        aeaProductionTitle: 'Test Production',
        aeaBusinessRep: 'John Doe',
      },
      isEditMode: true,
      expectation: () =>
        expectUpdateCall({
          companyId: 123,
          unionId: 456,
          company_union_configuration: {
            union_type: 'union',
            union_name: "Actor's Equity Association",
            agreement_type: 'Production',
            agreement_type_configuration: {
              aea_employer_id: 'AEA123',
              aea_production_title: 'Test Production',
              aea_business_representative: 'John Doe',
            },
            active: true,
          },
        }),
    },
    {
      name: 'covers handleSubmit with 29_hour_reading agreement type',
      formData: {
        unionStatus: { label: 'Union', value: 'union' },
        union: { label: "Actor's Equity Association", value: "Actor's Equity Association" },
        agreementType: '29_hour_reading',
      },
      isEditMode: true,
      expectation: () =>
        expectUpdateCall({
          companyId: 123,
          unionId: 456,
          company_union_configuration: {
            union_type: 'union',
            union_name: "Actor's Equity Association",
            agreement_type: '29_hour_reading',
            active: true,
          },
        }),
    },
    {
      name: 'covers handleSubmit with object-type agreementType',
      formData: {
        unionStatus: { label: 'Union', value: 'union' },
        union: { label: "Actor's Equity Association", value: "Actor's Equity Association" },
        agreementType: { value: 'development_agreement', label: 'Development Agreement' },
        tier: { label: 'Tier 1', value: 'Tier 1' },
      },
      isEditMode: true,
      expectation: () =>
        expectUpdateCall({
          companyId: 123,
          unionId: 456,
          company_union_configuration: {
            union_type: 'union',
            union_name: "Actor's Equity Association",
            agreement_type: 'development_agreement',
            agreement_type_configuration: {
              tier: 'Tier 1',
            },
            active: true,
          },
        }),
    },
  ];

  for (const { name, formData, expectation } of handleSubmitTests) {
    it(name, async () => {
      render(<UnionSetupForm onClose={mockOnSubmit} isViewMode={false} />);

      await executeHandleSubmit(formData);
      expectation();
    });
  }

  it('covers handleSubmit with non-union status and no existing union config', async () => {
    setupMocks({ ...mockCompany, union_configs: undefined });

    const mockFormData = {
      unionStatus: { label: 'Non-Union', value: 'non-union' },
    };

    render(<UnionSetupForm onClose={mockOnSubmit} isViewMode={false} />);

    await executeHandleSubmit(mockFormData);
    expectCreateCall({
      companyId: 123,
      company_union_configuration: {
        union_type: 'non-union',
        active: true,
      },
    });
  });
});
