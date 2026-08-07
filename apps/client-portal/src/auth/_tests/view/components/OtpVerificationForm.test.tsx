import { it, vi, expect, describe } from 'vitest';

import { render, screen } from 'src/test/test-utils';

vi.mock('src/components/hook-form', async () => {
  const actual = await vi.importActual('src/components/hook-form');

  return {
    ...actual,
    RHFCode: ({ name }: { name: string }) => (
      <input
        name={name}
        placeholder="-"
        aria-label="code"
        onChange={() => {}}
        data-testid="code-input"
      />
    ),
  };
});

import { OtpVerificationForm } from 'src/auth/view/components/OtpVerificationForm';

describe('OtpVerificationForm', () => {
  const mockEmail = 'test@example.com';

  it('renders verification form with email', () => {
    render(<OtpVerificationForm email={mockEmail} />);

    expect(screen.getByText('Please check your email!')).toBeInTheDocument();

    const matches = screen.getAllByText(
      (_, el) =>
        !!el?.textContent?.includes(`We've emailed a 6-digit confirmation code to ${mockEmail}`)
    );
    expect(matches.length).toBeGreaterThan(0);

    expect(screen.getByTestId('code-input')).toBeInTheDocument();
  });

  it('displays the correct email address', () => {
    const testEmail = 'user@test.com';
    render(<OtpVerificationForm email={testEmail} />);

    const matches = screen.getAllByText((_, el) => !!el?.textContent?.includes(testEmail));
    expect(matches.length).toBeGreaterThan(0);
  });
});
