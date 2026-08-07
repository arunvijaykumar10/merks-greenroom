import type { RHFTextFieldProps, RHFAutocompleteProps } from 'src/components/hook-form';

import { useFormContext } from 'react-hook-form';
import { it, vi, expect, describe, beforeEach } from 'vitest';

import { render, screen } from 'src/test/test-utils';

import { BankAccountContent } from '../BankAccountContent';

// Mock react-hook-form
vi.mock('react-hook-form', () => ({
  useFormContext: vi.fn(),
  useWatch: vi.fn(),
}));

// Mock RHF components
vi.mock('src/components/hook-form', () => ({
  RHFCheckbox: ({ name, label }: { name: string; label: string }) => (
    <div data-testid={`checkbox-${name}`}>{label}</div>
  ),
  RHFTextField: ({ name, label, disabled }: RHFTextFieldProps) => (
    <div data-testid={`textfield-${name}`}>
      {label} {disabled && '(disabled)'}
    </div>
  ),
  RHFAutocomplete: ({ name, label, options }: RHFAutocompleteProps) => (
    <div data-testid={`autocomplete-${name}`}>
      {label} - {options?.length} options
    </div>
  ),
}));

// Mock ViewField
vi.mock('../components', () => ({
  ViewField: ({ label, value }: { value: string | number; label: string }) => (
    <div data-testid={`view-field-${label.split(/\s+/).join('-').toLowerCase()}`}>
      {label}: {value}
    </div>
  ),
}));

const mockUseFormContext = vi.mocked(useFormContext);

describe('BankAccountContent', () => {
  const mockFormData = {
    bankName: 'Test Bank',
    routing_number_ach: '123456789',
    routing_number_wire: '987654321',
    accountNumber: '1234567890',
    accountType: { label: 'Checking', value: 'checking' },
    authorize: true,
  };

  beforeEach(() => {
    mockUseFormContext.mockReturnValue({
      setValue: vi.fn(),
      watch: vi.fn().mockImplementation(() => mockFormData),
    } as unknown as ReturnType<typeof useFormContext>);

    vi.doMock('react-hook-form', async () => ({
      ...(await vi.importActual('react-hook-form')),
      useWatch: vi.fn(() => 'Enter Manually'),
    }));
  });

  it('renders view mode correctly', () => {
    render(<BankAccountContent isViewMode />);

    expect(screen.getByText('Bank Name')).toBeInTheDocument();
    expect(screen.getByText('Test Bank')).toBeInTheDocument();
    expect(screen.getByText('Routing Number (ACH)')).toBeInTheDocument();
    expect(screen.getByText('123456789')).toBeInTheDocument();
    expect(screen.getByText('Account Type')).toBeInTheDocument();
    expect(screen.getByText('Checking')).toBeInTheDocument();
  });

  it('renders edit mode form fields', () => {
    render(<BankAccountContent isViewMode={false} />);

    expect(screen.getByTestId('autocomplete-selectedBank')).toHaveTextContent(
      'Select Bank or Enter Manually - 4 options'
    );
    expect(screen.getByTestId('textfield-bankName')).toHaveTextContent('Bank Name');
    expect(screen.getByTestId('textfield-routing_number_ach')).toHaveTextContent(
      'Routing Number (ACH)'
    );
    expect(screen.getByTestId('textfield-routing_number_wire')).toHaveTextContent(
      'Routing Number (Wire)'
    );
    expect(screen.getByTestId('textfield-accountNumber')).toHaveTextContent('Account Number');
    expect(screen.getByTestId('textfield-confirmAccountNumber')).toHaveTextContent(
      'Confirm Account Number'
    );
    expect(screen.getByTestId('autocomplete-accountType')).toHaveTextContent(
      'Account Type - 2 options'
    );
    expect(screen.getByTestId('checkbox-authorize')).toHaveTextContent(
      'I authorize credit/debit transactions for this account'
    );
  });

  it('shows enabled fields when manual bank entry is selected', () => {
    render(<BankAccountContent isViewMode={false} />);

    expect(screen.getByTestId('textfield-bankName')).toHaveTextContent('Bank Name');
    expect(screen.getByTestId('textfield-routing_number_ach')).toHaveTextContent(
      'Routing Number (ACH)'
    );
    expect(screen.getByTestId('textfield-routing_number_wire')).toHaveTextContent(
      'Routing Number (Wire)'
    );
  });
});
