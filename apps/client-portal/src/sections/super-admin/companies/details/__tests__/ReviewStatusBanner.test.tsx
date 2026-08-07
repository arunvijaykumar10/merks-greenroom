// Mock all external dependencies to isolate the component
import type * as Lodash from 'lodash';

import { it, vi, expect, describe } from 'vitest';

import { render, screen } from 'src/test/test-utils';

import { ReviewStatusBanner } from '../ReviewStatusBanner';

vi.mock('lodash', async (importOriginal) => {
  const actual = await importOriginal<typeof Lodash>();
  return {
    ...actual,
    startCase: (str: string) => str.charAt(0).toUpperCase() + str.slice(1),
  };
});

vi.mock('dayjs', () => ({
  default: (dateString: string) => ({
    format: () => `formatted:${dateString}`,
  }),
}));

vi.mock('src/components/iconify', () => ({
  Iconify: ({ icon, color }: { icon: string; color: string }) => (
    <div data-testid="iconify" data-icon={icon} data-color={String(color)} />
  ),
}));

vi.mock('../utils', () => ({
  getColor: vi.fn(),
}));

describe('ReviewStatusBanner', () => {
  it.each([
    {
      status: 'approved',
      expectedTitle: 'Company Approved',
      expectedIcon: 'mdi:check-circle',
      expectedSecondaryText: 'Approved',
    },
    {
      status: 'changes_requested',
      expectedTitle: 'Company Changes Requested',
      expectedIcon: 'mdi:close-circle',
      expectedSecondaryText: '',
    },
  ])(
    'should render correctly for status "$status"',
    ({ status, expectedTitle, expectedIcon, expectedSecondaryText }) => {
      render(<ReviewStatusBanner status={status} />);

      // Verify the main title text is correctly cased and displayed
      expect(screen.getByText(expectedTitle)).toBeInTheDocument();

      // Verify the correct icon is rendered based on status
      const icon = screen.getByTestId('iconify');
      expect(icon).toHaveAttribute('data-icon', expectedIcon);

      // Verify the secondary text if it exists
      if (expectedSecondaryText) {
        expect(screen.getByText(expectedSecondaryText)).toBeInTheDocument();
      }
    }
  );
});
