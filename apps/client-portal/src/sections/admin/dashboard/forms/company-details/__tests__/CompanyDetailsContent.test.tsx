import type { UseFormReturn } from 'react-hook-form';
import type {
  RHFSelectProps,
  RHFTextFieldProps,
  RHFAutocompleteProps,
} from 'src/components/hook-form';

import React from 'react';
import { useFormContext } from 'react-hook-form';
import { it, vi, expect, describe, beforeEach } from 'vitest';

import { render, screen } from 'src/test/test-utils';

import { CompanyDetailsContent } from '../CompanyDetailsContent';

const mockUseFormContext = vi.mocked(useFormContext);

const mockFormData = {
  entityName: 'Test Company',
  entityType: 'LLC',
  fein: '123456789',
  addressLine1: '123 Main St',
  addressLine2: 'Suite 100',
  city: 'New York',
  state: 'NY',
  zipCode: '10001',
  phoneNumber: '555-1234',
  payFrequency: 'Weekly',
  payPeriod: 'Current',
  payScheduleStart: '2024-01-01',
  checkNumber: '1001',
};

const setupMockFormContext = () => {
  mockUseFormContext.mockReturnValue({
    setValue: vi.fn(),
    watch: vi.fn(() => mockFormData),
  } as unknown as UseFormReturn);
};

const expectViewModeContent = () => {
  const viewTexts = ['Test Company', 'LLC', '123456789', '123 Main St', 'New York', 'NY', 'Weekly'];
  for (const text of viewTexts) {
    expect(screen.getByText(text)).toBeInTheDocument();
  }
};

const expectEditModeFields = () => {
  const fields = [
    { testId: 'textfield-entityName', content: 'Entity Name' },
    { testId: 'autocomplete-entityType', content: 'Entity Type - 5 options' },
    { testId: 'textfield-fein', content: 'FEIN' },
    { testId: 'textfield-addressLine1', content: 'Address Line 1' },
    { testId: 'textfield-addressLine2', content: 'Address Line 2' },
    { testId: 'textfield-city', content: 'City' },
    { testId: 'autocomplete-state', content: 'State - 4 options' },
    { testId: 'textfield-zipCode', content: 'Zip Code' },
    { testId: 'textfield-phoneNumber', content: 'Phone Number' },
    { testId: 'select-payFrequency', content: 'Pay Frequency - 2 options' },
    { testId: 'select-payPeriod', content: 'Pay Period - 2 options' },
    { testId: 'datepicker-payScheduleStart', content: 'Pay Schedule Start Date' },
    { testId: 'textfield-checkNumber', content: 'Check Number' },
  ];

  for (const { testId, content } of fields) {
    expect(screen.getByTestId(testId)).toHaveTextContent(content);
  }
};

// Mock react-hook-form
vi.mock('react-hook-form', () => ({ useFormContext: vi.fn() }));

// Mock RHF components
vi.mock('src/components/hook-form', () => ({
  RHFTextField: ({ name, label, required }: RHFTextFieldProps) => (
    <div data-testid={`textfield-${name}`}>
      {label} {required && '*'}
    </div>
  ),
  RHFSelect: ({ name, label, children }: RHFSelectProps) => {
    const childCount = React.Children.count(children);
    return (
      <div data-testid={`select-${name}`}>
        {label} - {childCount} options
      </div>
    );
  },

  RHFAutocomplete: ({ name, label, options }: RHFAutocompleteProps) => (
    <div data-testid={`autocomplete-${name}`}>
      {label} - {options?.length} options
    </div>
  ),
}));

// Mock SegmentedDatePicker
vi.mock('src/components/form-fields/SegmantedDatePicker', () => ({
  SegmentedDatePicker: ({ name, label }: { name: string; label: string }) => (
    <div data-testid={`datepicker-${name}`}>{label}</div>
  ),
}));

// Mock ViewField
vi.mock('../components', () => ({
  ViewField: ({ label, value }: { label: string; value: string | number }) => (
    <div data-testid={`view-field-${label.split(' ').join('-').toLowerCase()}`}>
      {label}: {value}
    </div>
  ),
}));

describe('CompanyDetailsContent', () => {
  beforeEach(setupMockFormContext);

  it('renders view mode correctly', () => {
    render(<CompanyDetailsContent isViewMode />);
    expectViewModeContent();
  });

  it('renders edit mode form fields', () => {
    render(<CompanyDetailsContent isViewMode={false} />);
    expectEditModeFields();
  });

  it('shows field labels without required indicators', () => {
    render(<CompanyDetailsContent isViewMode={false} />);

    const fields = ['fein', 'addressLine1', 'entityName', 'addressLine2'];

    for (const field of fields) {
      expect(screen.getByTestId(`textfield-${field}`)).not.toHaveTextContent('*');
    }
  });
});
