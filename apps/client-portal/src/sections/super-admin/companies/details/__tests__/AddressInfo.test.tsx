import { it, vi, expect, describe } from 'vitest';

import { render, screen } from 'src/test/test-utils';
import { type AddressInfo as AddressInfoType } from 'src/pages/common/companies/types';

import { AddressInfo } from '../AddressInfo';

// Mock the Iconify component as it's a simple display component and not the focus of this test.
vi.mock('src/components/iconify', () => ({
  Iconify: ({ icon }: { icon: string }) => <div data-testid="iconify">{icon}</div>,
}));

describe('AddressInfo', () => {
  const mockAddress: AddressInfoType = {
    address_line_1: '123 Test Avenue',
    address_line_2: 'Suite 101',
    city: 'Dev City',
    state: 'TS',
    zip_code: '54321',
    country: 'CodeLand',
    active_from: '2023-01-01',
    active_until: null,
  };

  const expectTextsInDocument = (texts: string[]) => {
    texts.forEach((text) => expect(screen.getByText(text)).toBeInTheDocument());
  };

  const expectTextsNotInDocument = (texts: string[]) => {
    texts.forEach((text) => expect(screen.queryByText(text)).not.toBeInTheDocument());
  };

  it('should render the full address when all details are provided', () => {
    render(<AddressInfo address={mockAddress} />);

    expectTextsInDocument([
      'Address Information',
      '123 Test Avenue',
      'Suite 101',
      'Dev City',
      'TS',
      '54321',
      'CodeLand',
    ]);

    expectTextsNotInDocument(['No Active Address Exists']);
  });

  it('should render correctly when address_line_2 is not provided', () => {
    const addressWithoutLine2 = { ...mockAddress, address_line_2: undefined };
    render(<AddressInfo address={addressWithoutLine2} />);

    expectTextsInDocument(['123 Test Avenue', 'Dev City', 'TS', '54321', 'CodeLand']);
    expectTextsNotInDocument(['Suite 101']);
  });

  it('should display an info alert when the address prop is not provided', () => {
    render(<AddressInfo />);

    expectTextsInDocument(['Address Information', 'No Active Address Exists']);
    expect(screen.getByRole('alert')).toBeInTheDocument();
  });
});
