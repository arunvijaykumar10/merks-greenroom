import { it, vi, expect, describe } from 'vitest';

import { render, screen, fireEvent } from 'src/test/test-utils';

import { FormResendCode } from 'src/auth/components/form-resend-code';

describe('<FormResendCode />', () => {
  it('renders default text and link', () => {
    render(<FormResendCode />);
    expect(screen.getByText(/Don’t have a code/i)).toBeInTheDocument();
    expect(screen.getByText('Resend')).toBeInTheDocument();
  });

  it('renders countdown when disabled and value is provided', () => {
    render(<FormResendCode disabled value={10} />);
    expect(screen.getByText('Resend (10s)')).toBeInTheDocument();
  });

  it('calls onResendCode when link is clicked and not disabled', () => {
    const mockFn = vi.fn();
    render(<FormResendCode onResendCode={mockFn} />);
    fireEvent.click(screen.getByText('Resend'));
    expect(mockFn).toHaveBeenCalled();
  });
});
