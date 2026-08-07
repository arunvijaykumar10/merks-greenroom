import { it, expect, describe } from 'vitest';

import { SvgIcon } from '@mui/material';

import { render, screen } from 'src/test/test-utils';

import { FormHead } from 'src/auth/components/form-head';

describe('<FormHead />', () => {
  it('renders title', () => {
    render(<FormHead title="Welcome" />);
    expect(screen.getByText('Welcome')).toBeInTheDocument();
  });

  it('renders description if provided', () => {
    render(<FormHead title="Title" description="This is a description" />);
    expect(screen.getByText('This is a description')).toBeInTheDocument();
  });

  it('does not render description if not provided', () => {
    render(<FormHead title="Title" />);
    expect(screen.queryByText('This is a description')).not.toBeInTheDocument();
  });

  it('renders icon if provided', () => {
    render(<FormHead title="Title" icon={<SvgIcon data-testid="mock-icon" />} />);
    expect(screen.getByTestId('mock-icon')).toBeInTheDocument();
  });

  it('applies sx prop correctly', () => {
    render(<FormHead title="Title" sx={{ textAlign: 'left' }} />);
    const title = screen.getByText('Title');
    expect(title.closest('div')).toHaveStyle('text-align: left');
  });
});
