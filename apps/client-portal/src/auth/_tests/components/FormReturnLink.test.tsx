import type { RouterLinkProps } from 'src/routes/components';

import { it, vi, expect, describe } from 'vitest';

import { SvgIcon, Typography } from '@mui/material';

import { render, screen } from 'src/test/test-utils';

import { FormReturnLink } from 'src/auth/components/form-return-link';

vi.mock('src/routes/components', () => ({
  RouterLink: ({ children, ...props }: RouterLinkProps) => <a {...props}>{children}</a>,
}));

vi.mock('src/components/iconify', () => ({
  Iconify: ({ icon, width }: { icon: string; width?: number }) => (
    <span data-testid="iconify" data-icon={icon} data-width={width} />
  ),
}));

describe('<FormReturnLink />', () => {
  it('renders with default icon and label', () => {
    render(<FormReturnLink href="/login" />);
    expect(screen.getByText('Return to sign in')).toBeInTheDocument();
    expect(screen.getByTestId('iconify')).toHaveAttribute('data-icon', 'eva:arrow-ios-back-fill');
  });

  it('renders with custom icon and label', () => {
    render(
      <FormReturnLink
        href="/custom"
        icon={<SvgIcon data-testid="custom-icon" />}
        label="Back to Home"
      />
    );
    expect(screen.getByText('Back to Home')).toBeInTheDocument();
    expect(screen.getByTestId('custom-icon')).toBeInTheDocument();
  });

  it('renders children if provided', () => {
    render(
      <FormReturnLink href="/custom">
        <Typography>Extra Content</Typography>
      </FormReturnLink>
    );
    expect(screen.getByText('Extra Content')).toBeInTheDocument();
  });

  it('renders with correct href', () => {
    render(<FormReturnLink href="/dashboard" />);
    const link = screen.getByRole('link');
    expect(link).toHaveAttribute('href', '/dashboard');
  });
});
