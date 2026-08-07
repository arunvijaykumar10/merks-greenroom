// Define FormValues type here since we're using it in the test
interface FormValues {
  signature_policy?: 'single' | 'double';
  signature?: File;
  primary_signature?: File;
  secondary_signature_type?: 'upload' | 'draw';
  secondary_signature?: File | string;
}
import type { FormProviderProps } from 'react-hook-form';
import type { Company } from 'src/pages/common/companies/types';

import { it, vi, expect, describe, beforeEach } from 'vitest';

import { render, screen, mockAuthValue } from 'src/test/test-utils';

import { SignatureForm } from '../SignatureForm';

// === Mocks ===
vi.mock('src/hooks', () => ({
  useCompany: vi.fn(),
  useS3Upload: vi.fn(),
}));

vi.mock('src/pages/common/companies/api', () => ({
  default: {
    reducerPath: 'companies_api',
    reducer: (state = {}) => state,
    middleware: () => (next: any) => (action: any) => next(action),
  },
  useAttachFileToRecordMutation: vi.fn(),
  useUpdateMutation: vi.fn(),
}));

vi.mock('src/auth/hooks', () => ({
  useAuthContext: vi.fn(),
}));

vi.mock('../SignatureContent', () => ({
  SignatureContent: ({ isViewMode }: { isViewMode: boolean }) => (
    <div data-testid="signature-content">
      Signature Content - View Mode: {isViewMode.toString()}
    </div>
  ),
}));

const mockHandleSubmit = vi.fn();
vi.mock('react-hook-form', () => ({
  useForm: () => ({ handleSubmit: mockHandleSubmit }),
  FormProvider: ({ children }: FormProviderProps) => <div>{children}</div>,
}));

vi.mock('@hookform/resolvers/zod', () => ({
  zodResolver: vi.fn(),
}));

vi.mock('./validation', () => ({
  signatureSchema: {},
}));

vi.mock('./defaultValues', () => ({
  getSignatureDefaultValues: vi.fn(() => ({})),
}));

const mockUseCompany = vi.mocked(await import('src/hooks')).useCompany;
const mockUseS3Upload = vi.mocked(await import('src/hooks')).useS3Upload;
const mockUseAuthContext = vi.mocked(await import('src/auth/hooks')).useAuthContext;
const mockUseAttachFileToRecordMutation = vi.mocked(
  await import('src/pages/common/companies/api')
).useAttachFileToRecordMutation;
const mockUseUpdateMutation = vi.mocked(
  await import('src/pages/common/companies/api')
).useUpdateMutation;

describe('SignatureForm', () => {
  const mockOnSubmit = vi.fn();
  const mockAttachFileToRecord = vi.fn();
  const mockUpdateCompany = vi.fn();
  const mockUploadFile = vi.fn();
  const mockUploadFiles = vi.fn();

  const mockAuthContext = {
    ...mockAuthValue,
    user: { last_accessed_company: { id: 123 } },
    authenticated: true,
    unauthenticated: false,
  };

  const mockCompany = {
    id: 123,
    name: 'Test Company',
    code: 'TEST',
    fein: '12-3456789',
    phone: '555-123-4567',
    signature_type: 'single' as const,
    signature_url: 'test-signature.png',
    onboarded: false,
    secondary_signature_url: '',
    company_type: 'corporation',
    approved: true,
    created_at: '2023-01-01',
    updated_at: '2023-01-01',
    addresses: [],
    has_class_codes: false,
  } as Company;

  beforeEach(() => {
    vi.clearAllMocks();
    mockUseAuthContext.mockReturnValue(mockAuthContext);
    mockUseCompany.mockReturnValue({
      company: mockCompany,
      error: undefined,
      isLoading: false,
      isError: false,
      refetchCompany: vi.fn(),
    });
    mockUseS3Upload.mockReturnValue({
      progress: 0,
      status: 'idle',
      uploadFile: mockUploadFile,
      uploadFiles: mockUploadFiles,
    });
    mockUseAttachFileToRecordMutation.mockReturnValue([
      mockAttachFileToRecord,
      { isLoading: false, reset: vi.fn() },
    ]);
    mockUseUpdateMutation.mockReturnValue([
      mockUpdateCompany,
      { isLoading: false, reset: vi.fn() },
    ]);
  });

  const captureHandler = (mockFormData: FormValues): (() => Promise<void>) => {
    let handler: (data: FormValues) => Promise<void>;
    mockHandleSubmit.mockImplementation((submitFn) => {
      handler = submitFn;
      return () => submitFn(mockFormData);
    });
    return async () => handler!(mockFormData);
  };

  it('renders form in view mode', () => {
    render(<SignatureForm onClose={mockOnSubmit} isViewMode />);
    expect(screen.getByTestId('signature-content')).toBeInTheDocument();
    expect(screen.getByText('Signature Content - View Mode: true')).toBeInTheDocument();
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
  });

  it('renders form in edit mode with save button', () => {
    render(<SignatureForm onClose={mockOnSubmit} isViewMode={false} />);
    expect(screen.getByText('Signature Content - View Mode: false')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Save' })).toBeInTheDocument();
  });

  it('covers single signature upload', async () => {
    const mockFormData: FormValues = {
      signature_policy: 'single' as const,
      signature: new File(['test'], 'signature.png', { type: 'image/png' }),
    };

    mockUploadFile.mockResolvedValue({ key: 'signature-key' });
    mockAttachFileToRecord.mockResolvedValue({});

    const handle = captureHandler(mockFormData);
    render(<SignatureForm onClose={mockOnSubmit} isViewMode={false} />);
    await handle();
    expect(mockAttachFileToRecord).toHaveBeenCalled();
    expect(mockOnSubmit).toHaveBeenCalled();
  });

  it('covers double signature with uploaded secondary', async () => {
    const mockFormData: FormValues = {
      signature_policy: 'double' as const,
      primary_signature: new File(['primary'], 'primary.png', { type: 'image/png' }),
      secondary_signature_type: 'upload' as const,
      secondary_signature: new File(['secondary'], 'secondary.png', { type: 'image/png' }),
    };

    mockUploadFiles.mockResolvedValue([{ key: 'primary-key' }, { key: 'secondary-key' }]);
    const handle = captureHandler(mockFormData);
    render(<SignatureForm onClose={mockOnSubmit} isViewMode={false} />);
    await handle();
    expect(mockAttachFileToRecord).toHaveBeenCalled();
    expect(mockOnSubmit).toHaveBeenCalled();
  });

  it('covers double signature with drawn secondary', async () => {
    const mockFormData: FormValues = {
      signature_policy: 'double' as const,
      primary_signature: new File(['primary'], 'primary.png', { type: 'image/png' }),
      secondary_signature_type: 'draw' as const,
      secondary_signature: 'data:image/png;base64,AAAA',
    };

    mockUploadFiles.mockResolvedValue([{ key: 'primary-key' }, { key: 'secondary-key' }]);
    const handle = captureHandler(mockFormData);
    render(<SignatureForm onClose={mockOnSubmit} isViewMode={false} />);
    await handle();
    expect(mockAttachFileToRecord).toHaveBeenCalled();
    expect(mockOnSubmit).toHaveBeenCalled();
  });
});
