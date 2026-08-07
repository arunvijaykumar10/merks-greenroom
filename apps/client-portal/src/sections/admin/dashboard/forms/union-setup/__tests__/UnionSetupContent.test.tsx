import type {
  RHFTextFieldProps,
  RHFRadioGroupProps,
  RHFAutocompleteProps,
} from 'src/components/hook-form';

import _ from 'lodash';
import { useFormContext } from 'react-hook-form';
import { it, vi, expect, describe, beforeEach } from 'vitest';

import { render, screen } from 'src/test/test-utils';

import { UnionSetupContent } from '../UnionSetupContent';

vi.mock('react-hook-form', () => ({
  useFormContext: vi.fn(),
}));

vi.mock('src/components/hook-form', () => ({
  RHFTextField: ({ name, label }: RHFTextFieldProps) => (
    <div data-testid={`textfield-${name}`}>{label}</div>
  ),
  RHFRadioGroup: ({ name, label, options }: RHFRadioGroupProps) => (
    <div data-testid={`radio-group-${name}`}>
      {label} - {options?.length} options
    </div>
  ),
  RHFAutocomplete: ({ name, label, options }: RHFAutocompleteProps) => (
    <div data-testid={`autocomplete-${name}`}>
      {label} - {options?.length} options
    </div>
  ),
}));

vi.mock('../components', () => ({
  ViewField: ({ label, value }: { label: string; value: string | number }) => (
    <div data-testid={`view-field-${_.join(_.split(label, /\s+/), '-').toLowerCase()}`}>
      {label}: {value}
    </div>
  ),
}));

const mockUseFormContext = vi.mocked(useFormContext);

describe('UnionSetupContent', () => {
  const mockFormData = {
    unionStatus: 'non-union',
    union: "Actor's Equity Association",
    agreementType: 'Production',
    musicalOrDramatic: 'Musical',
    tier: 'Tier 1',
    aeaEmployerId: 'AEA123',
    aeaProductionTitle: 'Test Production',
    aeaBusinessRep: 'John Doe',
  };

  beforeEach(() => {
    mockUseFormContext.mockReturnValue({
      watch: vi.fn().mockReturnValue(mockFormData),
      getValues: vi.fn(),
      setValue: vi.fn(),
      getFieldState: vi.fn(),
      trigger: vi.fn(),
      setError: vi.fn(),
      clearErrors: vi.fn(),
      reset: vi.fn(),
      resetField: vi.fn(),
      unregister: vi.fn(),
      formState: {
        isDirty: false,
        isValid: true,
        errors: {},
        isLoading: false,
        isSubmitted: false,
        isSubmitSuccessful: false,
        isSubmitting: false,
        touchedFields: {},
        dirtyFields: {},
        disabled: false,
      },
      control: {},
      handleSubmit: vi.fn(),
      register: vi.fn(),
      setFocus: vi.fn(),
    } as unknown as ReturnType<typeof useFormContext>);
  });

  it('renders view mode with non-union status', () => {
    render(<UnionSetupContent isViewMode />);

    expect(screen.getByText('Union Status')).toBeInTheDocument();
    expect(screen.getByText('non-union')).toBeInTheDocument();
  });

  it('renders view mode with union status and all fields', () => {
    const unionFormData = { ...mockFormData, unionStatus: 'union' };
    mockUseFormContext.mockReturnValue({
      watch: vi.fn().mockImplementation(() => unionFormData),
    } as unknown as ReturnType<typeof useFormContext>);

    render(<UnionSetupContent isViewMode />);

    expect(screen.getByText('Union Status')).toBeInTheDocument();
    expect(screen.getByText("Actor's Equity Association")).toBeInTheDocument();
    expect(screen.getByText('Agreement Type')).toBeInTheDocument();
    expect(screen.getByText('Musical or Dramatic')).toBeInTheDocument();
    expect(screen.getByText('AEA Employer ID')).toBeInTheDocument();
  });

  it('renders edit mode with union status radio group', () => {
    render(<UnionSetupContent isViewMode={false} />);

    expect(screen.getByTestId('radio-group-unionStatus')).toHaveTextContent(
      'Is this a union production? - 2 options'
    );
  });

  it('renders union field when union status is Union', () => {
    const unionFormData = { ...mockFormData, unionStatus: 'union' };
    mockUseFormContext.mockReturnValue({
      watch: vi.fn().mockImplementation(() => unionFormData),
    } as unknown as ReturnType<typeof useFormContext>);

    render(<UnionSetupContent isViewMode={false} />);

    expect(screen.getByTestId('autocomplete-union')).toHaveTextContent('Union - 1 options');
  });

  it('renders agreement type field when union is Actors Equity', () => {
    const unionFormData = {
      ...mockFormData,
      unionStatus: 'union',
      union: "Actor's Equity Association",
    };
    mockUseFormContext.mockReturnValue({
      watch: vi.fn().mockImplementation(() => unionFormData),
    } as unknown as ReturnType<typeof useFormContext>);

    render(<UnionSetupContent isViewMode={false} />);

    expect(screen.getByTestId('autocomplete-agreementType')).toHaveTextContent(
      'Agreement Type - 4 options'
    );
  });

  it('renders AEA fields for non-29-hour agreements', () => {
    const unionFormData = {
      ...mockFormData,
      unionStatus: 'union',
      union: "Actor's Equity Association",
      agreementType: 'Production',
    };
    mockUseFormContext.mockReturnValue({
      watch: vi.fn().mockImplementation(() => unionFormData),
    } as unknown as ReturnType<typeof useFormContext>);

    render(<UnionSetupContent isViewMode={false} />);

    expect(screen.getByTestId('textfield-aeaEmployerId')).toHaveTextContent('AEA Employer ID');
    expect(screen.getByTestId('textfield-aeaProductionTitle')).toHaveTextContent(
      'AEA Production Title'
    );
    expect(screen.getByTestId('textfield-aeaBusinessRep')).toHaveTextContent(
      'AEA Business Representative'
    );
  });
});
