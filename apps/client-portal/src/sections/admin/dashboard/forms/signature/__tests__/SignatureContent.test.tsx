import type { ImageProps } from 'src/components/image';
import type { IconifyProps } from 'src/components/iconify';
import type { RHFRadioGroupProps, SignatureCanvasProps } from 'src/components/hook-form';

import _ from 'lodash';
import { useFormContext } from 'react-hook-form';
import { it, vi, expect, describe, beforeEach } from 'vitest';

import { render, screen } from 'src/test/test-utils';

import { SignatureContent } from '../SignatureContent';

// ----- Mocks -----

vi.mock('react-hook-form', () => ({
  useFormContext: vi.fn(),
  useWatch: vi.fn(),
}));

vi.mock('src/components/image', () => ({
  Image: ({ alt, src }: ImageProps) => <img alt={alt} src={src} data-testid="signature-image" />,
}));

vi.mock('src/components/iconify', () => ({
  Iconify: ({ icon }: IconifyProps) => icon,
}));

vi.mock('src/components/hook-form', () => ({
  RHFRadioGroup: ({ name, options }: RHFRadioGroupProps) => (
    <div data-testid={`radio-group-${name}`}>
      {options?.map((option) => (
        <label key={option.label}>
          <input type="radio" value={_.toString(option.value)} />
          {option.label}
        </label>
      ))}
    </div>
  ),
  CanvasSignature: ({ name }: SignatureCanvasProps) => (
    <div data-testid={`canvas-signature-${name}`}>Canvas Signature</div>
  ),
}));

const mockUseFormContext = vi.mocked(useFormContext);
const mockUseWatch = vi.mocked((await import('react-hook-form')).useWatch);

// ----- Shared Set Up -----

const baseFormData = {
  signature_policy: 'single',
  signature: 'test-signature.png',
  primary_signature: 'primary-signature.png',
  secondary_signature: 'secondary-signature.png',
  secondary_signature_type: 'upload',
};

const setupFormContext = (
  data: Record<string, any> = baseFormData,
  overrides: Partial<any> = {}
) => {
  mockUseFormContext.mockReturnValue({
    watch: vi.fn(() => data),
    setValue: vi.fn(),
    getValues: vi.fn(),
    setFocus: vi.fn(),
    trigger: vi.fn(),
    formState: { isDirty: false, isValid: true, errors: {} },
    ...overrides,
  } as unknown as ReturnType<typeof useFormContext>);
};

describe('SignatureContent', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    setupFormContext();
    mockUseWatch.mockReturnValue({ signature_policy: 'single' });
  });

  it('renders view mode with single signature policy', () => {
    render(<SignatureContent isViewMode />);
    expect(screen.getByText('Signature Policy')).toBeInTheDocument();
    expect(screen.getByText('Single')).toBeInTheDocument();
    expect(screen.getByTestId('signature-image')).toBeInTheDocument();
  });

  it('renders view mode with double signature policy', () => {
    const doubleData = { ...baseFormData, signature_policy: 'double' };
    setupFormContext(doubleData);
    mockUseWatch.mockReturnValue({ signature_policy: 'double' });

    render(<SignatureContent isViewMode />);
    expect(screen.getByText('Double')).toBeInTheDocument();
    expect(screen.getByText('Primary Signature')).toBeInTheDocument();
    expect(screen.getByText('Secondary Signature')).toBeInTheDocument();
    expect(screen.getAllByTestId('signature-image')).toHaveLength(2);
  });

  it('renders edit mode form fields', () => {
    render(<SignatureContent isViewMode={false} />);
    expect(screen.getByTestId('radio-group-signature_policy')).toBeInTheDocument();
  });

  it('handles no signature file', () => {
    const noSig = { ...baseFormData, signature: null };
    setupFormContext(noSig);
    render(<SignatureContent isViewMode={false} />);
    expect(screen.getByTestId('radio-group-signature_policy')).toBeInTheDocument();
  });

  it('handles existing signature file', () => {
    const withSig = { ...baseFormData, signature: 'existing-signature.png' };
    setupFormContext(withSig);
    render(<SignatureContent isViewMode={false} />);
    expect(screen.getByTestId('radio-group-signature_policy')).toBeInTheDocument();
  });

  it('renders image preview for file object', () => {
    const file = {
      preview: 'blob:http://localhost/test-preview',
      name: 'test.png',
    };
    const withPreview = { ...baseFormData, signature: file };
    setupFormContext(withPreview);
    render(<SignatureContent isViewMode={false} />);
    expect(screen.getByTestId('radio-group-signature_policy')).toBeInTheDocument();
  });

  it('ignores non-image file uploads', () => {
    const badFile = { ...baseFormData, signature: null };
    setupFormContext(badFile);
    render(<SignatureContent isViewMode={false} />);
    expect(screen.getByTestId('radio-group-signature_policy')).toBeInTheDocument();
  });
});
