import { it, vi, expect, describe } from 'vitest';

import { render, screen } from 'src/test/test-utils';

import { InfoCard } from '../InfoCard';

// Mock the Iconify component, as its functionality is not the focus of this test.
vi.mock('src/components/iconify', () => ({
  Iconify: ({ icon }: { icon: string }) => <div data-testid="iconify">{icon}</div>,
}));

describe('InfoCard', () => {
  const testIcon = 'solar:pen-bold';
  const testLabel = 'Test Label';

  it('should always render the icon and label', () => {
    render(<InfoCard icon={testIcon} label={testLabel} />);

    // Check for the icon
    const iconElement = screen.getByTestId('iconify');
    expect(iconElement).toBeInTheDocument();
    expect(iconElement).toHaveTextContent(testIcon);

    // Check for the label
    expect(screen.getByText(testLabel)).toBeInTheDocument();
  });

  it.each([
    { value: 'Some Value', expected: 'Some Value' },
    { value: 12345, expected: '12345' },
    { value: '', expected: 'N/A' },
    { value: 0, expected: 'N/A' }, // `0 || 'N/A'` results in 'N/A'
  ])('should display "$expected" when the provided value is $value', ({ value, expected }) => {
    render(<InfoCard icon={testIcon} label={testLabel} value={value} />);

    // The value or its fallback should be rendered within an h6 tag.
    const valueElement = screen.getByRole('heading', { level: 6 });
    expect(valueElement).toBeInTheDocument();
    expect(valueElement).toHaveTextContent(String(expected));
  });
});
